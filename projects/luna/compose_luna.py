"""Compone «El programa de la Luna»: fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) + subtítulos palabra a palabra en
Impact + la voz de Javi (ElevenLabs, ajustada con ajustar_voz.py) + efectos SOLO de la biblioteca del canal (projects/*/assets/sfx), uno por
suceso y cortados cuando el suceso termina. Sin música. Los instantes salen de la voz (tiempos.json): son las mismas marcas que web/historia.js.

    python3 compose_luna.py [--test t1 t2 …] [--sfx]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
"""
import json
import os
import re
import subprocess
import sys
from multiprocessing import Pool

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.fin_draw import prog, hex_bgr  # noqa: E402
from engine.subs import Subs, norm  # noqa: E402

FPS, W, H = int(os.environ.get("FPS_IN", 60)), 1080, 1920
LINES = json.load(open(os.path.join(ROOT, "tiempos.json")))
_HJS = open(os.path.join(ROOT, "web", "historia.js"), encoding="utf-8").read()
END = float(re.search(r"export const FIN = ([\d.]+);", _HJS).group(1))          # = FIN de web/historia.js (lo escribe marcas.py)
N = int(round(END * FPS))
# la frase 10 NO tiene voz (ElevenLabs la cortó; Javi, 6-12: «trabaja sobre lo que hay»): va ESCRITA en pantalla en el plano final, con la
# letra de los subtítulos; entra palabra a palabra desde la marca «mandaselo» del plano final (marcas.py: CTA, CTA_T0, CTA_PASO)
CTA = "Mándaselo a quien dice que lo de la Luna fue mentira."
CTA_PASO = 0.04
T_CTA = float(re.search(r"nombre: 'final', m: \{ mandaselo: ([\d.]+)", _HJS).group(1))
CTA_Y = int(os.environ.get("CTA_Y", 1250))      # primer renglón del texto final (3 renglones: hasta ≈ 1550, por encima de la interfaz de abajo)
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
_K = {1: {"programa": GO, "Luna": GO, "tejió": GO, "mano": GO},
      2: {"1961": GO, "Kennedy": GO, "Luna": GO, "década": GO},
      3: {"Margaret": GO, "Hamilton": GO, "nave": GO},
      4: {"tejieron": GO, "mujeres": GO, "cobre": GO, "anillos": GO},
      5: {"uno": GO, "cero": GO, "borrarlas": GO},
      6: {"1969": GO, "Luna": GO, "alarma": GO, "1202": GO},
      7: {"sobrecargado": GO, "importante": GO, "justo": GO},
      8: {"Águila": GO, "aterrizado": GO},
      9: {"programa": GO, "foto": GO, "móvil": GO}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = CARD = None
SUB_Y0 = int(os.environ.get("SUB_Y0", 1430))     # en el tercio de abajo: los rótulos de la escena van arriba y la pieza en el centro


def compose(fi):
    t = fi / FPS
    img = cv2.imread(os.path.join(FRAMES, f"f{fi:05d}.jpg"))
    if img is None and os.environ.get("TEST_FONDO"): img = np.full((H, W, 3), 40, np.uint8)     # (solo --test sin fotogramas)
    if img.shape[1] != W: img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    img = img.astype(np.float32) / 255
    SUBS.draw(img, t, 1 - prog(t, T_CTA - 0.1, 0.1))             # el último subtítulo se va justo antes de que entre el texto final
    CARD.draw(img, t, 1 - prog(t, END - 0.45, 0.3))              # y el texto final se va antes del último fotograma (bucle)
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()


def init():
    global SUBS, CARD
    SUBS = Subs(LINES, KEY, {}, y=SUB_Y0, size=96, style="accent", accent=hex_bgr(WH), stroke=8, face="impact")
    ws = CTA.split()
    cta = [dict(w=w, start=T_CTA + k * CTA_PASO, end=(END if k == len(ws) - 1 else T_CTA + (k + 1) * CTA_PASO)) for k, w in enumerate(ws)]
    CARD = Subs([dict(text=CTA, start=T_CTA, end=END, words=cta)], {1: {norm("Mándaselo"): GO, norm("mentira"): GO}}, {}, y=CTA_Y, size=104,
                maxw=int(os.environ.get("CTA_W", 900)), max_words=99, max_chars=999, style="accent", accent=hex_bgr(WH), stroke=9, face="impact")
    # Ninguna frase de la voz sale escrita entera en la escena (los rótulos son cifras y etiquetas cortas: «1961», «1202», «+7 MIN»,
    # «UNA FOTO: ≈ 3 MB»…), así que no se quita ningún subtítulo. Si una pieza llega a escribir una frase dicha (p. ej. la de Houston),
    # quitar aquí sus trozos como en compose_niagara.py, para no leerla dos veces a la vez.


# ---------------------------------------------------------------- efectos
_CACHE = {}


def sample(name, sr):                             # mono, sin el silencio del principio, pico a 0,5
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
    return dict(programa1=k("programa", 1), luna1=k("Luna", 1), tejio=k("tejió", 1), mano=k("mano", 1),
                anio2=k("1961", 2), kennedy=k("Kennedy", 2), luna2=k("Luna", 2), decada=k("década", 2),
                equipo=k("equipo", 3), hamilton=k("Hamilton", 3), instrucciones=k("instrucciones", 3), nave=k("nave", 3),
                guardarlas=k("guardarlas", 4), tejieron=k("tejieron", 4), mujeres=k("mujeres", 4), hilo4=k("hilo", 4), cobre=k("cobre", 4),
                miles=k("miles", 4), anillos=k("anillos", 4),
                cruzaba=k("cruzaba", 5), uno=k("uno", 5), rodeaba=k("rodeaba", 5), cero=k("cero", 5), nada=k("nada", 5), borrarlas=k("borrarlas", 5),
                veinte=k("20", 6), anio6=k("1969", 6), minutos=k("minutos", 6), posarse6=k("posarse", 6), luna6=k("Luna", 6),
                alarma=k("alarma", 6), codigo=k("1202", 6),
                ordenador=k("ordenador", 7), sobrecargado=k("sobrecargado", 7), programa7=k("programa", 7), solto=k("soltó", 7),
                importante=k("importante", 7), justo=k("justo", 7), posarse7=k("posarse", 7),
                siete=k("Siete", 8), houston=k("Houston", 8), base=k("Base", 8), aguila=k("Águila", 8), aterrizado=k("aterrizado", 8),
                programa9=k("programa", 9), menos=k("menos", 9), foto=k("foto", 9), movil=k("móvil", 9),
                cta=T_CTA)


def sfx_track(path):
    from engine import sfx
    sr = sfx.SR
    out = np.zeros(int((END + 1) * sr))
    T = times()

    def put(name, t0, dur, g=1.0, fade=0.08, start=0.0, rate=1.0):
        x = sample(name, sr)[int(start * sr):]
        if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)   # (>1: más agudo y más corto; <1: más grave)
        x = x[:max(1, int(dur * sr))].copy()
        fi = min(len(x), int(0.004 * sr)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade * sr)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        sfx.mix(out, x, max(0.0, t0), g)

    def loop(name, t0, dur, g=1.0, fade=0.3, rate=1.0):          # un sonido continuo (el motor) que dura lo que dure el suceso
        x = sample(name, sr)
        if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
        n, xf = int(dur * sr), int(0.15 * sr)
        y = x.copy()
        while len(y) < n:                                         # empalmes con fundido cruzado de 0,15 s
            w = np.linspace(0, 1, xf)
            y = np.concatenate([y[:-xf], y[-xf:] * (1 - w) + x[:xf] * w, x[xf:]])
        y = y[:n].copy()
        fi = min(len(y), int(0.12 * sr)); y[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(y), int(fade * sr)); y[len(y) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        sfx.mix(out, y, max(0.0, t0), g)

    # PROVISIONAL (6-12): efectos elegidos de la biblioteca a falta de la voz y de ver la vista previa; se ajustan con ella.
    # 1 «El programa que llevó al hombre a la Luna se tejió a mano.» (CLAVE: manos que tejen; la Luna por la ventana)
    put("magisterio/ensartar", 0.0, 0.6, 0.22, 0.15)                            # primer fotograma: la aguja entra en un anillo
    put("magisterio/ensarte_clic", T["tejio"] - 0.02, 0.4, 0.18, 0.12)          # «tejió»: el hilo se ajusta
    put("gafas/aire", T["mano"] - 0.05, 0.8, 0.12, 0.3)                         # la cámara se aparta: el módulo entero
    # 2 «En 1961, Kennedy se propuso llegar a la Luna antes de que acabara la década.» (RELLENO: 4 planos de ≈ 1 s)
    put("lanzamiento/cifra", T["anio2"], 0.5, 0.20, 0.15)                       # «1961» sobre el atril
    put("gafas/whoosh", T["luna2"] - 0.08, 0.6, 0.12, 0.2)                     # corte a la Luna llena
    put("robo_banco/calendario", T["decada"] - 0.05, 0.8, 0.18, 0.25)          # el calendario salta de 1961 a 1969
    # 3 «El equipo de Margaret Hamilton escribió las instrucciones para guiar la nave.» (RELLENO)
    put("ade/papeles_vuelan", T["equipo"] - 0.05, 1.6, 0.16, 0.4)              # los listados caen y se apilan
    put("lanzamiento/tap", T["hamilton"] + 0.02, 0.06, 0.16, 0.03)             # «• MARGARET HAMILTON Y SU EQUIPO»
    # 4 «Para guardarlas, las tejieron: unas mujeres pasaban hilo de cobre por miles de anillos diminutos.» (CLAVE)
    put("magisterio/ensartar", T["hilo4"] - 0.02, 0.6, 0.22, 0.15)             # la aguja entra en el anillo y el hilo la sigue
    put("magisterio/ensarte_clic", T["cobre"] + 0.1, 0.4, 0.16, 0.12)
    put("medicina/campo", T["miles"] - 0.05, 1.3, 0.12, 0.4)                   # la cámara sube: miles de anillos
    # 5 «Si el hilo cruzaba el anillo, era un uno; si lo rodeaba, un cero. Y así, nada podía borrarlas.» (CLAVE: el mecanismo)
    put("magisterio/ensartar", T["cruzaba"] - 0.02, 0.6, 0.22, 0.15)           # el hilo pasa por dentro
    put("lanzamiento/cifra", T["uno"], 0.5, 0.20, 0.15)                         # «1»
    put("lanzamiento/desliza", T["rodeaba"] - 0.02, 0.5, 0.16, 0.15)           # otro hilo pasa por fuera
    put("lanzamiento/cifra", T["cero"], 0.5, 0.20, 0.15)                        # «0»
    put("economia/puntos", T["cero"] + 0.45, 0.8, 0.12, 0.25)                  # la fila «1 0 1 1 0 1…»
    put("cerradura/clunk", T["borrarlas"] - 0.02, 0.6, 0.22, 0.2)              # la tapa del módulo se cierra
    # 6 «El 20 de julio de 1969, a minutos de posarse en la Luna, saltó una alarma: 1202.» (CLAVE: tensión)
    put("lanzamiento/cifra", T["anio6"], 0.5, 0.20, 0.15)                       # «1969»
    loop("avion/motor", T["minutos"] - 0.2, T["alarma"] - T["minutos"] + 0.4, 0.10, 0.4, rate=0.8)   # el motor de descenso (grave)
    put("cripto/aviso", T["alarma"] - 0.02, 0.63, 0.20, 0.1)                    # la alarma en la cabina
    put("medicina/guardia", T["codigo"] - 0.02, 0.73, 0.16, 0.15)               # «1202» parpadea
    # 7 «El ordenador iba sobrecargado. Pero el programa sabía qué hacer: soltó lo menos importante y se quedó con lo justo para posarse.»
    put("gta6/codigo", T["ordenador"] - 0.05, 1.0, 0.12, 0.3)                   # dentro del ordenador: entran las tareas
    put("gta6/error", T["sobrecargado"] - 0.02, 0.63, 0.16, 0.15)               # la caja no da más y se pone roja
    put("medicina/caen", T["solto"] - 0.02, 1.2, 0.14, 0.35)                    # las tareas de abajo se caen
    put("cerradura/alineado", T["justo"] - 0.02, 0.73, 0.18, 0.2)               # queda «GUIAR LA NAVE»
    loop("avion/motor", T["posarse7"] - 0.2, LINES[6]["end"] - T["posarse7"] + 0.6, 0.08, 0.4, rate=0.8)   # el módulo sigue bajando
    # 8 «Siete minutos después: “Houston, aquí Base Tranquilidad. El Águila ha aterrizado”.» (CLAVE: emoción; después, silencio)
    put("lanzamiento/cifra", T["siete"], 0.5, 0.18, 0.15)                       # «+7 MIN»
    put("avion/impacto", T["houston"] - 0.1, 0.8, 0.26, 0.3)                    # las patas tocan el suelo
    put("avion/humo", T["houston"] - 0.05, 1.0, 0.10, 0.4)                      # el polvo se levanta y se asienta
    # 9 «Todo ese programa ocupaba menos que una sola foto de tu móvil.» (CLAVE: el «tú»)
    put("lanzamiento/sale", T["programa9"] - 0.02, 0.5, 0.16, 0.15)             # el módulo junto al móvil
    put("lanzamiento/tap", T["foto"] + 0.02, 0.06, 0.16, 0.03)                  # «UNA FOTO: ≈ 3 MB»
    put("lanzamiento/absorbe", T["movil"] - 0.02, 0.6, 0.16, 0.2)               # el módulo encoge hasta una esquina de la foto
    # 10 «Mándaselo a quien dice que lo de la Luna fue mentira.» (sin voz: el texto escrito; cierre y bucle)
    put("lanzamiento/mensaje", T["cta"] - 0.05, 0.6, 0.20, 0.25)
    put("magisterio/ensartar", END - 0.6, 0.6, 0.18, 0.15)                     # vuelven las manos que tejen: enlaza con el principio
    sfx.write(path, out, drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "luna.mp4")):
    missing = [i for i in range(N) if not os.path.exists(os.path.join(FRAMES, f"f{i:05d}.jpg"))]
    if missing:
        sys.exit(f"faltan {len(missing)} fotogramas (p. ej. {missing[:5]})")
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
        sfx_track(os.path.join(ROOT, "out", "sfx.wav")); print(times())
    elif len(sys.argv) > 1:
        main(os.path.join(ROOT, sys.argv[1]))
    else:
        main()
