"""«La IA en la calle» (Granada): el MONTAJE completo de las entrevistas, ≈ 69 s en vertical 1080 × 1920 a 60 fps.

Javi (15-12-2026): «quiero que dure entorno a 1 minuto 1,30… realmente perfecto, con efectos de vídeo, mostrando cosas por pantalla,
buena edición que solo salga lo más importante y las frases clave de la gente, y con ímpetu y marcándolo, cuando sea algo importante que
en el vídeo se note; empezar con fondo gris diciendo la frase más importante del vídeo». Y después: «el vídeo de las dos niñas óbvialo»
(IMG_9063 fuera: ni pieza, ni miniatura, ni foto del final).

Orden (ver PIEZAS):
  1. corto en GRIS: el cocinero, «Lo que hacen las manos no lo hace la IA» (la frase del vídeo), en letras grandes;
  2. la presentación de Javi en color (out/presentacion.mp4, de compose_presentacion.py: GRANADA e IA detrás de él y las miniaturas);
  3. pregunta 1, EDUCACIÓN: dos chicos que dicen que la mejora → el señor de la chaqueta de punto, «es un atraso»;
  4. pregunta 2, TRABAJO: «es una pregunta alucinante» → «va a afectar totalmente» (Excel, PDF) →
     «muchísimos trabajos… van a ser sustituidos» → el cocinero: informática sí, la cocina no: «lo que hacen las manos…» (otra vez en gris);
  5. pregunta 3, UN CONSEJO para la gente mayor: «que se lancen», «una biblioteca interactiva en la palma de la mano»;
  6. cierre: todas las caras y «¿Y TÚ QUÉ DICES? ¿MEJORA O ATRASO?».
Cómo se edita:
  · cortes: el reconocedor (Parakeet, out/asr) dice qué palabras entran en cada tramo, pero sus tiempos no valen para cortar (adelanta
    hasta 0,5 s la primera palabra tras una pausa y se salta algún «eh»): cada corte va al hueco de voz medido en la energía, relativa al
    ruido de alrededor (perfil, inicio_real, corte_entrada, corte_salida; «a»/«b» fijan un corte a mano), y cada tramo cortado se vuelve a
    pasar por el reconocedor (--verifica) hasta que no sobra ni falta una palabra; los tramos duran fotogramas enteros;
  · encuadre por persona: plano medio (la cabeza ≈ 21 % del ancho), con la cara buscada cada 0,2 s en su tramo (plantilla de GENTE,
    out/cabezas.json; --cabezas dibuja la comprobación); en cada corte de la misma persona, y en los «corte» de dentro de una frase larga,
    el plano cambia un 10 % para que el salto no se note; entre personas, un barrido con desenfoque de movimiento y «whoosh»;
  · «marcar» lo importante: golpe de zoom con temblor y golpe grave, sellos (MEJORA / ATRASO), palabra enorme (TOTALMENTE), emojis de
    Noto en color con borde blanco, oficios que se vuelven robots en «sustituidos», etiqueta «Trabaja en cocina»;
  · subtítulos palabra a palabra en Impact 96 (contorno 8) en y = 1430, como la presentación; palabras clave en amarillo, verde o rojo;
    la tarjeta de cada pregunta muestra la pregunta palabra a palabra (y entonces no hay subtítulo: el texto ya está en pantalla), y
    luego queda arriba el rótulo «PREGUNTA n · TEMA» mientras responden;
  · voz: cada pieza igualada (las preguntas llegan más fuertes), filtro de graves, compresión suave, −15 LUFS con loudnorm lineal en
    dos pasadas y limitador (level=0); efectos de la biblioteca del canal en assets/sfx, uno por suceso, sin música.
Las grabaciones NO se suben al repo (raw/ en .gitignore). Las que llegaron por la app venían comprimidas (720 × 1280 a 2,4 Mbps:
la app comprime los vídeos de más de ≈ 30 MB) y se veían borrosas al ampliarlas; desde el 15-12 raw/ tiene los ORIGINALES del iPhone
(1080 × 1920 HEVC a ≈ 12 Mbps, bajados de una carpeta de Drive con engine/baja_drive.py; las copias quedan en raw/comprimidos/).
Mismo nombre y mismos tiempos (el sonido es idéntico al milisegundo): el encuadre va en unidades de 720 de ancho, así que vale para
cualquier tamaño (al cambiar de grabación, borrar out/cabezas.json).

    python3 montaje.py --cortes            (lista de cortes → out/cortes.txt y audio → out/montaje_audio.wav)
    python3 montaje.py --verifica          (vuelve a oír cada tramo cortado)
    python3 montaje.py --cabezas           (dónde está cada cara → out/cabezas.json y hojas out/cabezas_*.jpg)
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

for _v in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):   # 4 procesos en 4 núcleos: cada uno con un hilo
    os.environ.setdefault(_v, "1")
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
         efectos=[("corte", "y"), ("emoji", "tareas", "📚", (790, 560))]),
    dict(id="cardigan", clip="IMG_9061", tramos=[(12.88, 14.30), (15.04, 16.70), (17.44, 22.40),
                                                    (29.27, 31.20, dict(a=29.27, b=31.06))],
         quien="cardigan", entrada="barrido",
         texto="Pero luego, claro, | estamos | recurriendo | a la IA para | *cualquier* *cosa* | que en teoría | hemos sabido | "
               "hacer siempre, | cosas *básicas*. | Es un… | es un !atraso! | al final.",
         efectos=[("corte", "que"), ("corte", "hacer"), ("emoji", "básicas", "✍️", (820, 520)), ("punch", "atraso", 0.12, 0.9),
                  ("sello", "atraso", "ATRASO", ROJO)]),
    dict(id="p2", clip="IMG_9064", tramos=[(0.00, 2.55, dict(a=0.0, b=2.56))], plano="ancho", pregunta=(2, "TRABAJO"),
         texto="¿Crees que la inteligencia artificial va a afectar el futuro laboral de los jóvenes?"),
    dict(id="wow", clip="IMG_9066", tramos=[(9.36, 12.56)], quien="barba", entrada="barrido",
         texto="Vale, | es una pregunta | *alucinante*.",
         efectos=[("punch", "alucinante", 0.12, 0.9), ("emoji", "alucinante", "🤯", (250, 470))]),
    dict(id="chaqueta", clip="IMG_9062", tramos=[(22.52, 24.12), (24.84, 26.84, dict(b=27.00)), (28.04, 29.24)], quien="chaqueta", entrada="barrido",
         texto="Sí, | va a afectar | *totalmente*. | Por ejemplo, | de hacer un *Excel*, | un *PDF* | o lo que sea.",
         efectos=[("palabra", "totalmente", "TOTALMENTE", GO), ("punch", "totalmente", 0.10, 0.5),
                  ("emoji", "excel", "📊", (830, 470)), ("emoji", "pdf", "📄", (830, 800))]),
    dict(id="trabajos", clip="IMG_9066", tramos=[(69.45, 73.05), (73.93, 75.05), (78.09, 80.57)], quien="barba",
         entrada="barrido",
         texto="El impacto laboral | es *impresionante*, | es decir, | hay *muchísimos* | *trabajos* | que se están | previendo | "
               "de que van a ser | !sustituidos!.",
         efectos=[("punch", "impresionante", 0.08, 0.5), ("oficios", "muchísimos", "sustituidos")]),
    dict(id="cocinero", clip="IMG_9064", tramos=[(15.04, 18.00), (18.16, 22.48, dict(b=22.76)), (23.70, 25.55, dict(b=25.62))],
         quien="cocinero", zoom=[1.0, 1.12, 1.22], entrada="barrido", gris_desde="lo",
         texto="Sobre todo | a los que trabajen | a nivel *informático*. | En mi caso | yo trabajo | en *cocina*, | entonces | "
               "me puede ayudar | en parte, | pero al final… | Lo que hacen las *manos* no lo hace la *IA*.",
         efectos=[("emoji", "informático", "💻", (790, 520)), ("etiqueta", "cocina", "👨‍🍳", "Trabaja en cocina"), ("corte", "entonces"),
                  ("frase", "lo"), ("punch", "ia", 0.10, 0.6)]),
    dict(id="p3", clip="IMG_9067", tramos=[(46.67, 50.27, dict(b=50.25))], plano="ancho", pregunta=(3, "UN CONSEJO"),
         texto="Un consejo para aquella gente más mayor que le tiene miedo a la IA…"),
    dict(id="lancen", clip="IMG_9067", tramos=[(52.51, 54.35, dict(b=54.12)), (55.79, 61.90, dict(b=61.72, fin=0.03)),
                                                  (63.07, 65.23, dict(b=65.01))],
         quien="barba2", entrada="barrido",
         texto="Uf, | que se *lancen*. | Una de las cosas | más chulas | que tiene la IA | es que es tener | en la mano, | "
               "en la *palma* | de la mano | una *biblioteca* | *interactiva*.",
         efectos=[("punch", "lancen", 0.10, 0.5), ("emoji", "lancen", "🚀", (250, 470)), ("emoji", "chulas", "✨", (250, 470)),
                  ("corte", "que#2"), ("corte", "es#1"), ("emoji", "palma", "📱", (250, 480)),
                  ("emoji", "biblioteca", "📚", (250, 820))]),
    dict(id="boton", clip="IMG_9067", tramos=[(87.34, 89.65, dict(b=89.58)), (89.80, 90.90, dict(a=89.96, b=90.80))], quien="barba2", zoom=[1.12, 1.0],
         texto="Abrir, | darle a un botón | y ponerse a hablar | con esa *biblioteca*.",
         efectos=[("emoji", "hablar", "💬", (260, 480))]),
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


# ------------------------------------------------------------------------------------------------------------------ encuadre
def fotos(clip, a, dur, fps=5, esc=0.5):
    """Fotogramas de la grabación desde «a» durante «dur» segundos, «fps» por segundo, reducidos a «esc» (BGR uint8)."""
    w, h = tam(clip)
    w2, h2 = int(round(w * esc / 2)) * 2, int(round(h * esc / 2)) * 2
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{max(0.0, a):.3f}", "-i", fuente(clip), "-t", f"{dur:.3f}",
                        "-vf", f"fps={fps},scale={w2}:{h2}:flags=area", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], capture_output=True)
    n = len(r.stdout) // (w2 * h2 * 3)
    return np.frombuffer(r.stdout, np.uint8)[:n * w2 * h2 * 3].reshape(n, h2, w2, 3)


def busca(img, tpl, cx, cy, radio):
    """La plantilla de la cara dentro de un radio alrededor de (cx, cy) (píxeles de img), a tres tamaños: (cx, cy, nota, escala)."""
    best = (cx, cy, -1.0, 1.0)
    for k in (0.88, 1.0, 1.12):
        t = cv2.resize(tpl, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        th, tw = t.shape[:2]
        x0, y0 = int(max(0, cx - radio - tw / 2)), int(max(0, cy - radio - th / 2))
        x1, y1 = int(min(img.shape[1], cx + radio + tw / 2)), int(min(img.shape[0], cy + radio + th / 2))
        if x1 - x0 <= tw or y1 - y0 <= th:
            continue
        r = cv2.matchTemplate(img[y0:y1, x0:x1], t, cv2.TM_CCOEFF_NORMED)
        _, v, _, (mx, my) = cv2.minMaxLoc(r)
        if v > best[2]:
            best = (x0 + mx + tw / 2, y0 + my + th / 2, v, k)
    return best


def cabezas():
    """Dónde está la cabeza de quien habla en cada tramo, en unidades de 720 de ancho: una recta (x, y en el primer y el último
    segundo del tramo) ajustada a la búsqueda de su cara cada 0,2 s (la de GENTE como plantilla). → out/cabezas.json"""
    p = os.path.join(OUT, "cabezas.json")
    if os.path.exists(p):
        return json.load(open(p))
    ESC = 0.5
    res, plantillas = {}, {}
    for P in LIN:
        if not P.get("quien"):
            continue
        g = GENTE[P["quien"]]
        u = tam(P["clip"])[0] / 720 * ESC                        # unidades de 720 → píxeles de la imagen reducida
        if P["quien"] not in plantillas:
            f = fotos(g["clip"], g["t"], 0.05, fps=60, esc=ESC)[0]
            cw, ch = g["cabeza"] * u, g["cabeza"] * 1.25 * u
            x0, y0 = int(g["x"] * u - cw / 2), int(g["y"] * u - ch / 2)
            plantillas[P["quien"]] = cv2.GaussianBlur(f[y0:y0 + int(ch), x0:x0 + int(cw)], (0, 0), 1.0)
        tpl = plantillas[P["quien"]]
        for k, tr in enumerate(P["trs"]):
            fs = fotos(P["clip"], tr["a"], tr["n"] / FPS, fps=5, esc=ESC)
            cx, cy, radio, pts = g["x"] * u, g["y"] * u, 200 * u, []
            for i, f in enumerate(fs):
                x, y, v, kk = busca(cv2.GaussianBlur(f, (0, 0), 1.0), tpl, cx, cy, radio)
                pts.append((i / 5, x / u, y / u, v, kk))
                if v > 0.45:
                    cx, cy, radio = x, y, 70 * u
            a = np.array(pts)
            ok = a[:, 3] > 0.35
            if ok.sum() < 2:
                ok[:] = True
            mx, my = np.median(a[ok, 1]), np.median(a[ok, 2])
            ok &= np.hypot(a[:, 1] - mx, a[:, 2] - my) < 60
            if ok.sum() < 2:
                ok = np.hypot(a[:, 1] - mx, a[:, 2] - my) < 1e9
            d = tr["n"] / FPS
            if ok.sum() >= 4 and d > 1.0:
                px, py = np.polyfit(a[ok, 0], a[ok, 1], 1), np.polyfit(a[ok, 0], a[ok, 2], 1)
                x0_, x1_, y0_, y1_ = np.polyval(px, 0), np.polyval(px, d), np.polyval(py, 0), np.polyval(py, d)
                v_max = 25 * d                                    # como mucho 25 u/s: si no, quieto en la mediana
                if np.hypot(x1_ - x0_, y1_ - y0_) > v_max:
                    x0_ = x1_ = float(np.median(a[ok, 1]))
                    y0_ = y1_ = float(np.median(a[ok, 2]))
            else:
                x0_ = x1_ = float(np.median(a[ok, 1]))
                y0_ = y1_ = float(np.median(a[ok, 2]))
            res[f"{P['id']}/{k}"] = dict(x0=float(x0_), y0=float(y0_), x1=float(x1_), y1=float(y1_), esc=float(np.median(a[ok, 4])),
                                         nota=float(np.median(a[:, 3])), muestras=[[round(float(q), 2) for q in r_] for r_ in pts])
            print(f"{P['id']:9s} tramo {k}: cabeza ({x0_:5.0f},{y0_:5.0f}) → ({x1_:5.0f},{y1_:5.0f})  nota {np.median(a[:, 3]):.2f}"
                  f"  ({ok.sum()}/{len(a)} búsquedas buenas)")
    json.dump(res, open(p, "w"), indent=1)
    return res


def cara(persona, n, w, h, desde=0.15, alto=0.40):
    """n fotogramas seguidos (60 fps) de la cara de «persona» mientras habla, recortada a w × h píxeles (BGR uint8), con la cabeza
    centrada y a «alto» de arriba: para las miniaturas de la presentación y el mosaico del final."""
    P = next(P for P in LIN if P.get("quien") == persona and not P.get("gris"))
    tr, c = P["trs"][0], cabezas()[f"{P['id']}/0"]
    cab = GENTE[persona]["cabeza"] * c["esc"]
    u = tam(P["clip"])[0] / 720
    cw = cab * 2.3
    ch = cw * h / w
    d = tr["n"] / FPS
    out = []
    for i, f in enumerate(fotos(P["clip"], tr["a"] + desde, n / FPS + 0.05, fps=60, esc=1.0)[:n]):
        q = min(1.0, (desde + i / FPS) / d)
        hx, hy = c["x0"] + (c["x1"] - c["x0"]) * q, c["y0"] + (c["y1"] - c["y0"]) * q
        x0 = min(max(hx - cw / 2, 0), 720 - cw)
        y0 = min(max(hy - alto * ch, 0), 1280 - ch)
        s = w / (cw * u)
        M = np.array([[s, 0, -x0 * u * s], [0, s, -y0 * u * s]], np.float64)
        out.append(cv2.warpAffine(f, M, (w, h), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT))
    while len(out) < n:
        out.append(out[-1])
    return out


def hoja_cabezas():
    """Hoja de comprobación: principio, mitad y final de cada tramo con la cara encontrada (verde) → out/cabezas.jpg."""
    C = cabezas()
    filas = []
    for P in LIN:
        for k, tr in enumerate(P.get("trs", [])):
            if not P.get("quien"):
                continue
            c = C[f"{P['id']}/{k}"]
            d = tr["n"] / FPS
            fila = []
            for q in (0.05, 0.5, 0.95):
                f = fotos(P["clip"], tr["a"] + q * d, 0.05, fps=60, esc=0.25)[0].copy()
                u = tam(P["clip"])[0] / 720 * 0.25
                x, y = c["x0"] + (c["x1"] - c["x0"]) * q, c["y0"] + (c["y1"] - c["y0"]) * q
                cab = GENTE[P["quien"]]["cabeza"] * c["esc"]
                cv2.rectangle(f, (int((x - cab / 2) * u), int((y - cab * 0.62) * u)), (int((x + cab / 2) * u), int((y + cab * 0.62) * u)),
                              (0, 255, 0), 2)
                cv2.putText(f, f"{P['id']} {k} {tr['a'] + q * d:.1f}", (4, 14), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 255), 1)
                fila.append(f)
            filas.append(np.hstack(fila))
    hojas = [np.vstack(filas[i:i + 6]) for i in range(0, len(filas), 6)]
    for i, h_ in enumerate(hojas):
        cv2.imwrite(os.path.join(OUT, f"cabezas_{i}.jpg"), h_, [cv2.IMWRITE_JPEG_QUALITY, 85])
    return len(hojas)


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
    """(archivo, segundo de salida del pico, ganancia, segundo en que se corta o None) de cada suceso: uno por suceso (si en la misma
    palabra hay golpe y sello, o golpe y emoji, suena solo uno)."""
    L = []
    for P in LIN:
        if P["id"] == "presentacion":
            # del gris al color: el «whoosh» largo, cortado antes del «Hoy» (0,08 s de la presentación; Javi, 6-12)
            L.append(("whoosh_largo.mp3", P["t0"] - 0.11, 0.55, P["t0"] + 0.05))
        if P.get("entrada") == "barrido":
            L.append(("whoosh.mp3", P["t0"], 0.30, None))
        if P.get("pregunta"):
            L.append(("pregunta.mp3", P["t0"] + 0.03, 0.32, None))
        if P["id"] == "final":
            L.append(("titulo.mp3", P["t0"] + 0.30, 0.45, None))
        efs = P.get("efectos", [])
        con_sello = {ef[1] for ef in efs if ef[0] == "sello"}
        con_golpe = {ef[1] for ef in efs if ef[0] == "punch"}
        for ef in efs:
            tipo = ef[0]
            if tipo == "punch" and ef[1] not in con_sello:
                L.append(("impacto.mp3", palabra(P, ef[1])["s"], 0.55 if P.get("gris") or P["id"] == "cocinero" else 0.40, None))
            elif tipo == "sello":
                L.append(("sello.mp3", palabra(P, ef[1])["s"] + 0.10, 1.8, None))
            elif tipo == "emoji" and ef[1] not in con_golpe:
                L.append(("pop.mp3", palabra(P, ef[1])["s"] + 0.05, 0.9, None))
            elif tipo == "etiqueta":
                L.append(("tarjeta.mp3", palabra(P, ef[1])["s"], 1.4, None))
            elif tipo == "oficios":
                L.append(("pop.mp3", palabra(P, ef[1])["s"] + 0.05, 0.8, None))
                L.append(("glitch.mp3", palabra(P, ef[2])["s"] + 0.15, 0.30, None))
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
    for f, tp, g, hasta in sfx_lista():
        r = ffaudio(["-i", os.path.join(SFXD, f), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"])
        s = np.frombuffer(r.stdout, np.float32).reshape(-1, 2) * g
        if hasta is not None:                                    # cortado en «hasta» con 50 ms de bajada
            k = int(round((hasta - (tp - pico(f))) * SR))
            r_ = int(0.05 * SR)
            s = s[:max(0, k)].copy()
            s[-r_:] *= np.linspace(1, 0, min(r_, len(s)), dtype=np.float32)[:, None]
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


# ------------------------------------------------------------------------------------------------------------------ vídeo
YW = np.array([0.114, 0.587, 0.299], np.float32)                 # luminancia en BGR
_yy, _xx = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = (1 - 0.17 * np.clip(((_xx - W / 2) / (W * 0.62)) ** 2 + ((_yy - H * 0.45) / (H * 0.62)) ** 2, 0, 1.6))[..., None]
OSCURO = (1 - 0.50 * np.clip((_yy[:, :1] - 760) / 340, 0, 1) ** 1.5)[..., None]        # debajo de la frase grande (gris)
del _yy, _xx
GRIS_TXT, TINTA_TXT = "#A9AFB7", TINTA
OFICIOS = ["🧑‍💼", "🧑‍💻", "🧑‍🏫", "🧑‍⚕️", "👷"]
FINAL_CARAS = ["gris", "gorra", "cardigan", "chaqueta", "barba", "cocinero"]
FRASE = [(["LO", "QUE", "HACEN"], 150), (["LAS", "MANOS"], 205), (["NO", "LO", "HACE"], 150), (["LA", "IA"], 300)]
FRASE_AMARILLAS = {"MANOS", "IA"}
FRASE_Y = 1150                                                     # centro del bloque de la frase grande
CHIP_Y, CARD_Y, SELLO_Y, PALABRA_Y, ETIQ_Y, OFI_Y = 205, 250, 1130, 1185, 1250, 345


@lru_cache(None)
def anton(size):
    return ImageFont.truetype(ANTON, size)


@lru_cache(None)
def letrero(txt, size, color, stroke):
    """Texto en Anton con contorno negro y sombra: (rgb, a, pad, asc) — la línea base queda en y = pad + asc."""
    f = anton(size)
    asc, desc = f.getmetrics()
    pad = stroke + int(size * 0.22)
    w, h = int(f.getlength(txt)) + 2 * pad, asc + desc + 2 * pad
    fill, edge = Image.new("L", (w, h), 0), Image.new("L", (w, h), 0)
    ImageDraw.Draw(fill).text((pad, pad), txt, font=f, fill=255)
    ImageDraw.Draw(edge).text((pad, pad), txt, font=f, fill=255, stroke_width=stroke, stroke_fill=255)
    a_f, a_e = np.asarray(fill, np.float32) / 255, np.asarray(edge, np.float32) / 255
    sh = np.roll(cv2.GaussianBlur(a_e, (0, 0), size * 0.05), int(size * 0.045), axis=0) * 0.6
    a = a_e + sh * (1 - a_e)
    rgb = a_f[..., None] * np.array(hex_bgr(color), np.float32)
    return rgb.astype(np.float32), a.astype(np.float32), pad, asc


@lru_cache(None)
def emoji_bgra(ch):
    f = ImageFont.truetype(EMOJI_FONT, 109)
    im = Image.new("RGBA", (420, 220), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((10, 10), ch, font=f, embedded_color=True)
    im = im.crop(im.getbbox())
    a = np.asarray(im, np.float32) / 255
    return a[..., [2, 1, 0]].copy(), a[..., 3].copy()


@lru_cache(None)
def sticker(ch, size, borde=True):
    """Emoji de Noto en color, del tamaño «size», con borde blanco de pegatina y sombra suave (o sin borde)."""
    rgb, a = emoji_bgra(ch)
    k = size / max(a.shape)
    it = cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC
    rgb, a = np.clip(cv2.resize(rgb, None, fx=k, fy=k, interpolation=it), 0, 1), np.clip(cv2.resize(a, None, fx=k, fy=k, interpolation=it), 0, 1)
    b = int(round(size * 0.07)) if borde else 0
    pad = b + int(size * 0.14)
    a2 = np.pad(a, pad)
    rgb2 = np.pad(rgb, ((pad, pad), (pad, pad), (0, 0)))
    if b:
        out_a = cv2.GaussianBlur(cv2.dilate(a2, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * b + 1, 2 * b + 1))), (0, 0), 0.9)
        out_a = np.maximum(out_a, a2)
    else:
        out_a = a2
    sh = np.roll(cv2.GaussianBlur(out_a, (0, 0), size * 0.045), int(size * 0.05), axis=0) * 0.42
    A = out_a + sh * (1 - out_a)
    col = rgb2 * a2[..., None] + (out_a - a2)[..., None]
    return (col / np.maximum(A, 1e-4)[..., None]).astype(np.float32), A.astype(np.float32)


@lru_cache(None)
def caja(w, h, r, color, borde=0, color_borde="#FFFFFF", sombra=0.38, pad=34):
    """Rectángulo redondeado (con borde de otro color si «borde») y sombra hacia abajo: (rgb, a)."""
    from engine.fin_draw import rrect_mask
    m_out = np.zeros((h + 2 * pad, w + 2 * pad), np.float32)
    m_out[pad:pad + h, pad:pad + w] = rrect_mask(w, h, r)
    m_in = m_out
    if borde:
        m_in = np.zeros_like(m_out)
        m_in[pad:pad + h, pad:pad + w] = rrect_mask(w, h, r, borde)
    A = m_out
    if sombra > 0 and pad > 0:
        sh = np.roll(cv2.GaussianBlur(m_out, (0, 0), pad * 0.42), int(pad * 0.38), axis=0) * sombra
        A = m_out + sh * (1 - m_out)
    col = m_in[..., None] * np.array(hex_bgr(color), np.float32) + (m_out - m_in)[..., None] * np.array(hex_bgr(color_borde), np.float32)
    return (col / np.maximum(A, 1e-4)[..., None]).astype(np.float32), A.astype(np.float32)


def txt(t_, size, weight, color):
    from engine.fin_draw import text
    return text(t_, size, weight, color, 0.0, 0.0)


# -------------------------------------------------------------- sucesos de cada pieza (en segundos de salida)
def tramo_con(P, w):
    return next(tr for tr in P["trs"] if tr["o"] - 1e-6 <= w["s"] < tr["o"] + tr["n"] / FPS + 1e-6)


def preparar(P):
    """Los sucesos de la pieza ya con su segundo: golpes, sellos, emojis, la frase grande, desde cuándo va en gris…"""
    ev = []
    P["gris_t"] = P["t0"] if P.get("gris") else 1e9
    if P.get("gris_desde"):
        P["gris_t"] = tramo_con(P, palabra(P, P["gris_desde"]))["o"]
    for ef in P.get("efectos", []):
        tipo = ef[0]
        if tipo == "frase":
            i0 = 0 if ef[1] is None else P["palabras"].index(palabra(P, ef[1]))
            t0 = P["t0"] if ef[1] is None else tramo_con(P, P["palabras"][i0])["o"]
            ev.append(dict(tipo="frase", t=t0, palabras=P["palabras"][i0:]))
            P["frase_i0"] = i0
        elif tipo == "punch":
            ev.append(dict(tipo="punch", t=palabra(P, ef[1])["s"], amp=ef[2], dur=ef[3]))
        elif tipo == "sello":
            ev.append(dict(tipo="sello", t=palabra(P, ef[1])["s"] + 0.10, texto=ef[2], color=ef[3]))
        elif tipo == "emoji":
            ev.append(dict(tipo="emoji", t=palabra(P, ef[1])["s"] + 0.03, ch=ef[2], pos=ef[3]))
        elif tipo == "palabra":
            w = palabra(P, ef[1])
            i = P["palabras"].index(w)
            fin = P["palabras"][i + 1]["s"] - 0.10 if i + 1 < len(P["palabras"]) else w["s"] + 1.0
            ev.append(dict(tipo="palabra", t=w["s"] - 0.03, fin=min(w["s"] + 1.1, fin), texto=ef[2], color=ef[3]))
        elif tipo == "etiqueta":
            ev.append(dict(tipo="etiqueta", t=palabra(P, ef[1])["s"], ch=ef[2], texto=ef[3], fin=min(P["gris_t"], P["t1"])))
        elif tipo == "oficios":
            ev.append(dict(tipo="oficios", t=palabra(P, ef[1])["s"] + 0.02, flip=palabra(P, ef[2])["s"] + 0.12))
        elif tipo == "corte":
            ev.append(dict(tipo="corte", t=round((palabra(P, ef[1])["s"] - 0.03) * FPS) / FPS))
    P["ev"] = ev
    # el rótulo de arriba («PREGUNTA n · TEMA») en las respuestas de cada pregunta
    return P


BLOQUE = None
for _P in LIN:
    if _P.get("pregunta"):
        BLOQUE = _P["pregunta"]
    elif _P["id"] == "final":
        BLOQUE = None
    _P["bloque"] = BLOQUE if not _P.get("pregunta") and "clip" in _P else None
    if "palabras" in _P:
        preparar(_P)
_primera = {}
for _P in LIN:
    if _P.get("bloque") and _P["bloque"][0] not in _primera:
        _primera[_P["bloque"][0]] = _P["t0"]
N_PREG = max(P["pregunta"][0] for P in LIN if P.get("pregunta"))


def lineas_subs():
    """Los subtítulos: cada trozo marcado con «|» es una línea; las palabras de color, con su color."""
    lines, key = [], {}
    for P in LIN:
        if "palabras" not in P or P.get("pregunta") or P.get("subs") is False:
            continue
        ws = P["palabras"][:P.get("frase_i0", len(P["palabras"]))]
        cur = []
        for w in ws + [None]:
            if cur and (w is None or w["nuevo"]):
                lines.append(dict(text=" ".join(x["w"] for x in cur), start=cur[0]["s"], end=cur[-1]["e"],
                                  words=[dict(w=x["w"], start=x["s"], end=x["e"]) for x in cur]))
                cols = {norm(x["w"]): x["col"] for x in cur if x["col"]}
                if cols:
                    key[len(lines)] = cols
                cur = []
            if w is not None:
                cur.append(w)
    return lines, key


SUBS = Subs(*lineas_subs(), emoji={}, y=SUB_Y, size=96, maxw=920, max_words=6, max_chars=26, W=W, style="accent",
            accent=hex_bgr(WH), stroke=8, face="impact", seguido=True)


def ocultar_subs(P, t):
    """Sin subtítulo mientras está la palabra grande (texto en escena = sin subtítulo duplicado) y hasta que entra el trozo
    siguiente: si no, el subtítulo de esa misma palabra asomaba 2 fotogramas al irse ella."""
    for e in P.get("ev", []):
        if e["tipo"] == "palabra" and e["t"] - 0.05 <= t:
            sig = min((c["t0"] for c in SUBS.chunks if c["t0"] > e["t"] + 0.03 + 1e-6), default=1e9)
            if t < max(e["fin"], sig - 1e-6):
                return True
    return False


# -------------------------------------------------------------- encuadre y movimiento de cámara
def ventana(P, k, t):
    """El recorte de la grabación (x0, y0, ancho en unidades de 720) del tramo k de la pieza P en el segundo t, y la cabeza."""
    tr = P["trs"][k]
    q = clamp((t - tr["o"]) / (tr["n"] / FPS))
    if P.get("plano") == "ancho":                                    # las preguntas: el plano entero, acercándose un 5 %
        qp = clamp((t - P["t0"]) / (P["t1"] - P["t0"]))
        cw = 720 / (1 + 0.05 * eio(qp))
        cx, cy = 360, 610
        return min(max(cx - cw / 2, 0), 720 - cw), min(max(cy - cw * 16 / 9 * 0.48, 0), 1280 - cw * 16 / 9), cw, (cx, cy)
    g, c = GENTE[P["quien"]], cabezas()[f"{P['id']}/{k}"]
    zooms = P.get("zoom") or [1.0, 1.10]
    z = zooms[k % len(zooms)] * (1 + 0.025 * q)                    # el encuadre alterna en cada corte y se acerca despacio
    nc = sum(1 for e in P.get("ev", []) if e["tipo"] == "corte" and tr["o"] <= e["t"] <= t + 1e-6)
    if nc % 2:
        z *= 1 / 1.10 if zooms[k % len(zooms)] >= 1.1 else 1.10
    cw = min(640.0, max(420.0, g["cabeza"] * c["esc"] / 0.21)) / z      # plano medio: la cabeza, ≈ 21 % del ancho
    hx, hy = c["x0"] + (c["x1"] - c["x0"]) * q, c["y0"] + (c["y1"] - c["y0"]) * q
    x0 = min(max(hx - (0.5 - 0.07 * g["mira"]) * cw, 0), 720 - cw)
    y0 = min(max(hy - 0.34 * cw * 16 / 9, 0), 1280 - cw * 16 / 9)
    return x0, y0, cw, (hx, hy)


def env_golpe(u, dur):
    if u < 0:
        return 0.0
    return u / 0.034 if u < 0.034 else 1 - eo(clamp((u - 0.034) / dur))


def matriz(P, k, t):
    x0, y0, cw, (hx, hy) = ventana(P, k, t)
    u = tam(P["clip"])[0] / 720
    s = W / (cw * u)
    M = np.array([[s, 0, -x0 * u * s], [0, s, -y0 * u * s], [0, 0, 1]], np.float64)
    z, dx, dy = 1.0, 0.0, 0.0
    for e in P.get("ev", []):
        v = t - e["t"]
        if e["tipo"] == "punch":
            z += e["amp"] * env_golpe(v, e["dur"])
        if e["tipo"] in ("punch", "sello") and 0 <= v < 0.24:
            a = (9 if e["tipo"] == "punch" else 12) * (1 - v / 0.24) ** 2
            dx += a * np.sin(v * 97)
            dy += a * np.cos(v * 71)
    if z != 1.0:
        px, py = (hx - x0) / cw * W, (hy - y0) / cw * W
        M = np.array([[z, 0, px * (1 - z)], [0, z, py * (1 - z)], [0, 0, 1]]) @ M
    M[0, 2] += dx
    M[1, 2] += dy
    return M


def look(img, gris):
    """Nitidez (el plano medio amplía la grabación ≈ 1,1–1,9× desde los originales de 1080), un punto más de color y contraste, viñeta
    suave; o blanco y negro."""
    img = cv2.addWeighted(img, 1.55, cv2.GaussianBlur(img, (0, 0), 1.4), -0.55, 0)
    Y = img @ YW
    if gris:
        img = np.repeat(((Y - 0.42) * 1.2 + 0.39)[..., None], 3, axis=2)
    else:
        img = Y[..., None] + (img - Y[..., None]) * 1.10
        img = (img - 0.45) * 1.05 + 0.45
    return img * VIG


# -------------------------------------------------------------- lo que se dibuja encima
def frase_layout():
    """Dónde va cada palabra de la frase grande (centro y línea base), con su sprite."""
    filas, y = [], 0.0
    for k, (ws, size) in enumerate(FRASE):
        f = anton(size)
        cap = -f.getbbox("H", anchor="ls")[1]
        sp = size * 0.22
        anchos = [f.getlength(w) for w in ws]
        tot = sum(anchos) + sp * (len(ws) - 1)
        esc = min(1.0, 960 / tot)
        y += (cap * esc) if k == 0 else (cap * esc + 0.20 * size * esc)
        filas.append((ws, size, esc, anchos, sp, tot, y, cap))
    alto = y
    out = []
    for ws, size, esc, anchos, sp, tot, yb, cap in filas:
        x = W / 2 - tot * esc / 2
        base = FRASE_Y - alto / 2 + yb
        for w, a in zip(ws, anchos):
            out.append(dict(w=w, size=int(round(size * esc)), cx=x + a * esc / 2, base=base, cap=cap * esc))
            x += (a + sp) * esc
    return out


FRASE_POS = frase_layout()


def dibuja_frase(img, e, t):
    for w, pos in zip(e["palabras"], FRASE_POS):
        ts = w["s"] - 0.02
        if t < ts:
            continue
        ia = pos["w"] == "IA"
        p = clamp((t - ts) / (0.12 if ia else 0.09))
        col = GO if pos["w"] in FRASE_AMARILLAS else "#FFFFFF"
        rgb, a, pad, asc = letrero(pos["w"], pos["size"], col, max(6, int(pos["size"] * 0.055)))
        cy = pos["base"] - (pad + asc) + a.shape[0] / 2
        paste(img, (rgb, a), pos["cx"], cy, clamp(p * 3), scale=(1.9 - 0.9 * eo(p)) if ia else (1.35 - 0.35 * eo(p)))


def dibuja_sello(img, e, t, t_fin):
    v = t - e["t"]
    if v < 0 or t >= t_fin:
        return
    rgb, a, pad, asc = letrero(e["texto"], 112, "#FFFFFF", 0)
    tw, th = a.shape[1] - 2 * pad, int(asc * 0.80)
    bw, bh = tw + 76, th + 46
    base = caja(bw, bh, 20, e["color"], borde=8, color_borde="#FFFFFF")
    spr_rgb, spr_a = base[0].copy(), base[1]
    pb = 34
    blend(spr_rgb, pb + (bw - (a.shape[1])) / 2, pb + (bh - th) / 2 - (pad + asc - th), rgb, a)
    p = clamp(v / 0.11)
    s = 2.1 - 1.1 * eo(p) if p < 1 else 1.0
    q = clamp((t - (t_fin - 0.10)) / 0.10)
    paste(img, (spr_rgb, spr_a), 540, SELLO_Y, clamp(p * 5) * (1 - q), scale=s * (1 - 0.3 * q), rot=7)


def dibuja_palabra(img, e, t):
    v = t - e["t"]
    if v < 0 or t >= e["fin"]:
        return
    size = 240
    while anton(size).getlength(e["texto"]) > 960 and size > 120:
        size -= 6
    rgb, a, pad, asc = letrero(e["texto"], size, e["color"], 12)
    p = clamp(v / 0.10)
    q = clamp((t - (e["fin"] - 0.10)) / 0.10)
    paste(img, (rgb, a), 540, PALABRA_Y, clamp(p * 4) * (1 - q), scale=(1.7 - 0.7 * eo(p)) * (1 + 0.12 * q))


def dibuja_emoji(img, e, t, t_fin):
    v = t - e["t"]
    fin = min(t_fin, e["t"] + 1.25)
    if v < 0 or t >= fin:
        return
    p = clamp(v / 0.30)
    q = clamp((t - (fin - 0.14)) / 0.14)
    x, y = e["pos"]
    y += -8 * np.sin(v * 5.5) * clamp(v / 0.3)
    paste(img, sticker(e["ch"], 176), x, y, clamp(p * 4), scale=(0.2 + 0.8 * eback(p)) * (1 - 0.8 * q * q), rot=-14 * (1 - eo(p)))


def dibuja_etiqueta(img, e, t):
    v = t - e["t"]
    if v < 0 or t >= e["fin"]:
        return
    from engine.fin_draw import text_w
    bw, bh = int(text_w(e["texto"], 52, "black")) + 132, 104
    spr = caja(bw, bh, 52, "#FFFFFF")
    rgb, a = spr[0].copy(), spr[1]
    pb = 34
    em = sticker(e["ch"], 74, borde=False)
    blend(rgb, pb + 54 - em[1].shape[1] / 2, pb + (bh - em[1].shape[0]) / 2, em[0], em[1])
    tr_, ta = txt(e["texto"], 52, "black", TINTA)
    blend(rgb, pb + 104 - int(52 * 0.35) - 4, pb + (bh - ta.shape[0]) / 2 + 2, tr_, ta)
    p = clamp(v / 0.32)
    paste(img, (rgb, a), 60 - pb - (1 - eo(p)) * (bw + 120), ETIQ_Y, 1.0, anchor="l")


def dibuja_oficios(img, e, t, t_fin):
    if t < e["t"] or t >= t_fin:
        return
    for i, ch in enumerate(OFICIOS):
        ti = e["t"] + 0.07 * i
        if t < ti:
            continue
        p = clamp((t - ti) / 0.26)
        q = clamp((t - (e["flip"] + 0.06 * i)) / 0.24)
        robot = q >= 0.5
        sx = max(0.04, abs(np.cos(np.pi * q)))
        cx = 540 + (i - 2) * 186
        disco = caja(150, 150, 75, TINTA if robot else "#FFFFFF", borde=7 if robot else 0, color_borde=ROJO)
        s = 0.3 + 0.7 * eback(p)
        paste(img, disco, cx, OFI_Y, clamp(p * 4), scale=s, sx=sx)
        paste(img, sticker("🤖" if robot else ch, 96, borde=False), cx, OFI_Y, clamp(p * 4), scale=s, sx=sx)
    g = t - e["flip"]
    if 0 <= g < 0.42 and int(g * 60) % 3 != 2:                     # el fallo de imagen al volverse robots
        y0, y1 = OFI_Y - 110, OFI_Y + 110
        d = int(10 * (1 - g / 0.42)) + 2
        band = img[y0:y1]
        band[..., 0] = np.roll(band[..., 0], d, axis=1)
        band[..., 2] = np.roll(band[..., 2], -d, axis=1)


@lru_cache(None)
def tarjeta_pregunta(n, texto):
    """La tarjeta blanca de la pregunta: base (rgb, a), sitio de cada palabra y su altura."""
    size, lh, padx, pady_top, pady_bot, ancho = 66, 80, 52, 72, 46, 960
    ws = texto.split()
    pos, x, y = [], 0.0, 0
    for w in ws:
        wl = txt(w, size, "black", TINTA)[1].shape[1] - 2 * (int(size * 0.35) + 4)
        if x > 0 and x + wl > ancho - 2 * padx:
            x, y = 0.0, y + 1
        pos.append((x, y))
        x += wl + size * 0.28
    alto = pady_top + (y + 1) * lh + pady_bot - (lh - size)
    rgb, a = caja(ancho, alto, 38, "#FFFFFF")
    rgb = rgb.copy()
    pb = 34
    from engine.fin_draw import text_w
    tab = caja(int(text_w(f"PREGUNTA {n}/{N_PREG}", 34, "black")) + 44, 62, 31, GO, sombra=0.0, pad=0)
    return dict(rgb=rgb, a=a, pos=pos, size=size, lh=lh, padx=padx, pady=pady_top, pb=pb, ancho=ancho, alto=alto, tab=tab,
                tab_txt=f"PREGUNTA {n}/{N_PREG}")


def dibuja_pregunta(img, P, t):
    n, tema = P["pregunta"]
    texto = " ".join(w["w"] for w in P["palabras"])
    C = tarjeta_pregunta(n, texto)
    rgb, a = C["rgb"].copy(), C["a"].copy()
    pb, size = C["pb"], C["size"]
    tp = int(size * 0.35) + 4
    for w, (x, y) in zip(P["palabras"], C["pos"]):
        dicha = t >= w["s"] - 0.03
        r_, a_ = txt(w["w"], size, "black", TINTA_TXT if dicha else GRIS_TXT)
        blend(rgb, pb + C["padx"] + x - tp, pb + C["pady"] + y * C["lh"] - tp, r_, a_)
    # la pestaña amarilla «PREGUNTA n/3», montada sobre el borde de arriba
    tab_rgb, tab_a = C["tab"]
    tx, ty = pb + C["padx"] - 6, pb - 31
    big = np.zeros((a.shape[0] + 40, a.shape[1], 3), np.float32)
    big_a = np.zeros(big.shape[:2], np.float32)
    big[40:], big_a[40:] = rgb, a
    blend(big, tx, ty + 40, tab_rgb, tab_a)
    big_a[ty + 40:ty + 40 + tab_a.shape[0], tx:tx + tab_a.shape[1]] = np.maximum(
        big_a[ty + 40:ty + 40 + tab_a.shape[0], tx:tx + tab_a.shape[1]], tab_a)
    tr_, ta = txt(C["tab_txt"], 34, "black", TINTA)
    blend(big, tx + 22 - (int(34 * 0.35) + 4), ty + 40 + (62 - ta.shape[0]) / 2 + 1, tr_, ta)
    v = t - P["t0"]
    p = clamp(v / 0.26)
    paste(img, (big, big_a), 540, CARD_Y + C["alto"] / 2 - 20, clamp(p * 5), scale=0.86 + 0.14 * eback(p))


def dibuja_chip(img, P, t):
    if not P.get("bloque"):
        return
    n, tema = P["bloque"]
    tx = f"PREGUNTA {n} · {tema}"
    tr_, ta = txt(tx, 36, "black", TINTA)
    bw = ta.shape[1] - 2 * (int(36 * 0.35) + 4) + 56
    rgb, a = caja(bw, 66, 33, GO, sombra=0.3, pad=24)
    rgb = rgb.copy()
    blend(rgb, 24 + 28 - (int(36 * 0.35) + 4), 24 + (66 - ta.shape[0]) / 2 + 1, tr_, ta)
    p = clamp((t - _primera[n] - 0.08) / 0.30)
    paste(img, (rgb, a), 540, CHIP_Y - (1 - eo(p)) * 160, clamp(p * 3))


@lru_cache(None)
def foto_final(persona):
    f = cara(persona, 1, 470, 540, desde=0.6, alto=0.36)[0].astype(np.float32) / 255
    rgb, a = caja(470 + 16, 540 + 16, 28, "#FFFFFF", sombra=0.5)
    rgb = rgb.copy()
    m = np.zeros((540, 470), np.float32)
    from engine.fin_draw import rrect_mask
    m[:] = rrect_mask(470, 540, 22)
    sub = rgb[34 + 8:34 + 8 + 540, 34 + 8:34 + 8 + 470]
    sub[:] = sub * (1 - m[..., None]) + f * m[..., None]
    return rgb, a


def frame_final(t):
    img = np.empty((H, W, 3), np.float32)
    img[:] = hex_bgr("#0E1013")
    giros = [-3, 2.5, 2, -2.5, -2, 3]
    dim = 1 - 0.50 * eo(clamp((t - 0.30) / 0.14))
    capa = np.zeros_like(img)
    for i, p_ in enumerate(FINAL_CARAS):
        cx, cy = 290 + (i % 2) * 500, 395 + (i // 2) * 575
        p = clamp((t - 0.045 * i) / 0.26)
        paste(img, foto_final(p_), cx, cy, clamp(p * 4), scale=0.7 + 0.3 * eback(p), rot=giros[i])
    img *= dim
    del capa
    # la pregunta de bando (RECETA: que divida al que mira): «¿MEJORA O ATRASO?», con los colores de los sellos del vídeo
    for k, (partes, size, base) in enumerate(FINAL_TEXTO):
        v = t - (0.30 + 0.10 * k)
        if v >= 0:
            p = clamp(v / 0.12)
            linea(img, partes, size, base, clamp(p * 4), 1.6 - 0.6 * eo(p))
    v = t - 0.75
    if v >= 0:
        p = clamp(v / 0.28)
        paste(img, sticker("👇", 170), 540, 1475 + 22 * abs(np.sin(v * 6.0)) * clamp(v / 0.3), clamp(p * 4), scale=0.3 + 0.7 * eback(p))
    return img


FINAL_TEXTO = [([("¿Y TÚ QUÉ DICES?", "#FFFFFF")], 120, 770), ([("¿MEJORA", VERDE)], 250, 1060), ([("O", "#FFFFFF"), ("ATRASO?", ROJO)], 250, 1320)]


def linea(img, partes, size, base, alpha, scale):
    """Una línea de Anton con palabras de distintos colores, centrada y que cabe en 980 px; cada palabra entra con su golpe."""
    sp = 0.22
    tot = sum(anton(size).getlength(tx) for tx, _ in partes) + sp * size * (len(partes) - 1)
    size = int(size * min(1.0, 980 / tot))
    f = anton(size)
    ws = [f.getlength(tx) for tx, _ in partes]
    x = W / 2 - (sum(ws) + sp * size * (len(partes) - 1)) / 2
    for (tx, col), w in zip(partes, ws):
        rgb, a, pad, asc = letrero(tx, size, col, max(8, int(size * 0.05)))
        paste(img, (rgb, a), x + w / 2, base - (pad + asc) + a.shape[0] / 2, alpha, scale=scale)
        x += w + sp * size


# -------------------------------------------------------------- transiciones
def barrido(img, s, lado):
    """El barrido entre personas: la imagen se va (lado −1) o llega (lado +1) en horizontal con desenfoque de movimiento."""
    dx = lado * s * s * 420
    out = cv2.warpAffine(img, np.array([[1, 0, dx], [0, 1, 0]], np.float64), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    L = int(s * 150) | 1
    return cv2.blur(out, (L, 1)) if L > 2 else out


def zoom_rafaga(img, z):
    """Zoom con desenfoque radial (cinco copias de 1 a z) para entrar o salir de la presentación."""
    acc = np.zeros_like(img)
    for k in range(5):
        zk = 1 + (z - 1) * k / 4
        M = np.array([[zk, 0, W / 2 * (1 - zk)], [0, zk, 880 * (1 - zk)]], np.float64)
        acc += cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    return acc / 5


# -------------------------------------------------------------- el fotograma
def pieza_de(fi):
    for P in LIN:
        if int(round(P["t0"] * FPS)) <= fi < int(round(P["t1"] * FPS)):
            return P
    return LIN[-1]


def tramo_idx(P, fi):
    for k, tr in enumerate(P["trs"]):
        o = int(round(tr["o"] * FPS))
        if o <= fi < o + tr["n"]:
            return k, fi - o
    return len(P["trs"]) - 1, P["trs"][-1]["n"] - 1


def componer(P, fi, src):
    """El fotograma fi de la salida (float32 BGR) a partir del de la grabación (o de la presentación)."""
    t = fi / FPS
    f0, f1 = int(round(P["t0"] * FPS)), int(round(P["t1"] * FPS))
    if P["id"] == "final":
        img = frame_final(t - P["t0"])
    elif P["id"] == "presentacion":
        img = src.astype(np.float32) / 255
        j = fi - f0
        if j < 4:
            img = zoom_rafaga(img, 1 + 0.16 * (1 - (j + 1) / 5) ** 2)
    else:
        k, _ = tramo_idx(P, fi)
        img = cv2.warpAffine(src, matriz(P, k, t)[:2], (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
        img = look(img.astype(np.float32) / 255, t >= P["gris_t"] - 1e-6)
        ev = P.get("ev", [])
        fr = next((e for e in ev if e["tipo"] == "frase" and t >= e["t"] - 1e-6), None)
        if fr:
            img *= OSCURO
            dibuja_frase(img, fr, t)
        for e in ev:
            if e["tipo"] == "oficios":
                dibuja_oficios(img, e, t, P["t1"])
        for e in ev:
            if e["tipo"] == "sello":
                dibuja_sello(img, e, t, min(P["t1"], e["t"] + 1.45))
            elif e["tipo"] == "palabra":
                dibuja_palabra(img, e, t)
            elif e["tipo"] == "emoji":
                dibuja_emoji(img, e, t, P["t1"])
            elif e["tipo"] == "etiqueta":
                dibuja_etiqueta(img, e, t)
        if P.get("pregunta"):
            dibuja_pregunta(img, P, t)
        elif not fr and not ocultar_subs(P, t):
            SUBS.draw(img, t)
        # transiciones: la llegada con barrido, y la salida si la pieza siguiente llega con barrido
        sig = LIN[LIN.index(P) + 1] if LIN.index(P) + 1 < len(LIN) else None
        if P.get("entrada") == "barrido" and fi - f0 < 4:
            img = barrido(img, 1 - (fi - f0 + 1) / 5, 1)
        if sig is not None and sig.get("entrada") == "barrido" and f1 - fi <= 4:
            img = barrido(img, 1 - (f1 - fi) / 5, -1)
        if sig is not None and sig["id"] == "presentacion" and f1 - fi <= 4:
            img = zoom_rafaga(img, 1 + 0.22 * (1 - (f1 - fi) / 5) ** 2)
    if P.get("bloque"):
        dibuja_chip(img, P, t)
    return img


class Lector:
    """Fotogramas seguidos de una grabación desde el segundo «a» (60 fps, BGR uint8)."""
    def __init__(self, path, a, n):
        w, h = tam_ruta(path)
        self.w, self.h, self.last = w, h, None
        self.p = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{max(0.0, a):.4f}", "-i", path, "-frames:v", str(n), "-vf",
                                   "fps=60,scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int,format=bgr24",
                                   "-f", "rawvideo", "-"], stdout=subprocess.PIPE)

    def lee(self):
        b = self.p.stdout.read(self.w * self.h * 3)
        if len(b) == self.w * self.h * 3:
            self.last = np.frombuffer(b, np.uint8).reshape(self.h, self.w, 3)
        return self.last

    def cierra(self):
        self.p.stdout.close()
        self.p.kill()
        self.p.wait()


@lru_cache(None)
def tam_ruta(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:stream_side_data=rotation",
                        "-of", "json", path], capture_output=True, text=True)
    s_ = json.loads(r.stdout)["streams"][0]
    rot = next((int(d.get("rotation", 0)) for d in s_.get("side_data_list", []) if "rotation" in d), 0)
    return (s_["height"], s_["width"]) if abs(rot) % 180 == 90 else (s_["width"], s_["height"])


def fuente_de(P, fi):
    """(clave del lector, ruta, segundo de la grabación, fotogramas que quedan) para el fotograma fi de la pieza P."""
    if P["id"] == "presentacion":
        j = fi - int(round(P["t0"] * FPS))
        return ("presentacion",), P["video"], j / FPS, int(round(P["dur"] * FPS)) - j
    k, j = tramo_idx(P, fi)
    tr = P["trs"][k]
    return (P["id"], k), fuente(P["clip"]), tr["a"] + j / FPS, tr["n"] - j


ENC_V = ["-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p",
         "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-colorspace", "bt709", "-color_primaries", "bt709",
         "-color_trc", "bt709", "-color_range", "tv"]


def render_parte(args):
    i, f0, f1 = args
    cv2.setNumThreads(1)
    dst = os.path.join(OUT, f"parte_{i}.mp4")
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
                            "-i", "-", *ENC_V, "-threads", "2", dst], stdin=subprocess.PIPE)
    lector, clave = None, None
    for fi in range(f0, f1):
        P = pieza_de(fi)
        src = None
        if P["id"] != "final":
            key, ruta, a, n = fuente_de(P, fi)
            if key != clave:
                if lector:
                    lector.cierra()
                lector, clave = Lector(ruta, a, n), key
            src = lector.lee()
        img = componer(P, fi, src)
        enc.stdin.write((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes())
        if (fi - f0) % 300 == 0:
            print(f"  parte {i}: {fi - f0}/{f1 - f0}", flush=True)
    if lector:
        lector.cierra()
    enc.stdin.close()
    enc.wait()
    return dst


def render(procesos=4):
    from multiprocessing import Pool
    os.makedirs(OUT, exist_ok=True)
    corte = [int(round(NFR * k / procesos)) for k in range(procesos + 1)]
    with Pool(procesos) as pool:
        partes = pool.map(render_parte, [(k, corte[k], corte[k + 1]) for k in range(procesos)])
    lista = os.path.join(OUT, "partes.txt")
    open(lista, "w").write("".join(f"file '{p_}'\n" for p_ in partes))
    audio_ = os.path.join(OUT, "montaje_audio.wav")
    dst = os.path.join(OUT, "calle_ia.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lista, "-i", audio_, "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", dst], check=True)
    for p_ in partes:
        os.remove(p_)
    os.remove(lista)
    return dst


def test(ts):
    out = os.path.join(OUT, "mtest")
    os.makedirs(out, exist_ok=True)
    for t in ts:
        fi = int(round(t * FPS))
        P = pieza_de(fi)
        src = None
        if P["id"] != "final":
            _, ruta, a, n = fuente_de(P, fi)
            L = Lector(ruta, a, 1)
            src = L.lee()
            L.cierra()
        img = componer(P, fi, src)
        cv2.imwrite(os.path.join(out, f"m{t:06.2f}.jpg"), (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])


if __name__ == "__main__" and "--cabezas" in sys.argv:
    print(hoja_cabezas(), "hojas → out/cabezas_*.jpg")

if __name__ == "__main__" and "--verifica" in sys.argv:
    verifica()

if __name__ == "__main__" and "--cortes" in sys.argv:
    cortes()
    print("audio →", mezcla())

if __name__ == "__main__" and "--test" in sys.argv:
    test([float(x) for x in sys.argv[sys.argv.index("--test") + 1:]])

if __name__ == "__main__" and len(sys.argv) == 1:
    if not os.path.exists(os.path.join(OUT, "montaje_audio.wav")):
        mezcla()
    print("vídeo →", render())
