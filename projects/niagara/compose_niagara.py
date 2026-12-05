"""Compone «La central del Niágara»: fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) + subtítulos palabra a palabra en Impact + la voz de
Javi (ElevenLabs, ajustada con ajustar_voz.py) + efectos SOLO de la biblioteca del canal (projects/*/assets/sfx), uno por suceso y cortados cuando
el suceso termina. Sin música. Los instantes salen de la voz (tiempos.json): son las mismas marcas que web/historia.js.

    python3 compose_niagara.py [--test t1 t2 …] [--sfx]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
"""
import json
import os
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
END = LINES[-1]["end"] + 1.2                                # como en web/historia.js (FIN)
N = int(END * FPS)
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
GO, R, WH = "#FFD54A", "#FF5A4E", "#F2F4F6"
_K = {1: {"niño": GO, "Tesla": GO, "rueda": GO, "gigante": GO, "cataratas": GO, "Niágara": GO},
      2: {"tío": GO, "América": GO, "construirla": GO},
      3: {"1895": GO, "central": GO, "gigante": GO, "corriente": GO, "alterna": GO},
      4: {"Dentro": GO, "agua": GO, "cae": GO, "pozo": GO, "40": GO, "metros": GO, "turbina": GO},
      5: {"eje": GO, "larguísimo": GO, "imanes": GO, "cobre": GO},
      6: {"imán": GO, "cobre": GO, "electrones": GO, "corriente": GO},
      7: {"año": GO, "Buffalo": GO, "40": GO, "kilómetros": GO},
      8: {"Treinta": GO, "años": GO, "ideas": GO, "realidad": GO, "Niágara": GO},
      9: {"Hoy": GO, "electricidad": GO, "casa": GO, "imanes": GO, "giran": GO, "cobre": GO},
      10: {"Mándaselo": GO, "sueño": GO, "niño": GO}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None
SUB_Y0 = int(os.environ.get("SUB_Y0", 1430))     # en el tercio de abajo: los rótulos de la escena van arriba y la pieza en el centro


def compose(fi):
    t = fi / FPS
    img = cv2.imread(os.path.join(FRAMES, f"f{fi:05d}.jpg"))
    if img.shape[1] != W: img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    img = img.astype(np.float32) / 255
    SUBS.draw(img, t, 1 - prog(t, END - 0.5, 0.3))
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()


def init():
    global SUBS
    SUBS = Subs(LINES, KEY, {}, y=SUB_Y0, size=96, style="accent", accent=hex_bgr(WH), stroke=8, face="impact")
    # la frase de Tesla («Treinta años después… en el Niágara») ya sale escrita en el aire, palabra a palabra (web/cataratas.js, plano
    # «sueno»): sin subtítulo abajo, para no leerla dos veces a la vez
    a, b = at("Treinta", 8), LINES[7]["words"][-1]["end"]
    SUBS.chunks = [c for c in SUBS.chunks if not (a <= c["words"][0]["start"] <= b)]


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
    """Las marcas de web/historia.js (segundos absolutos de cada palabra). Igual que allí: «metros» y «kilometros» son el «40»
    que se oye (el contador llega a 40 ahí) y «cobre» en las frases 5 y 9 es «cables» («cables de cobre»)."""
    k = lambda w, li, n=1: at(w, li, n)
    return dict(imagino=k("imaginó", 1), rueda=k("rueda", 1), cataratas=k("cataratas", 1), niagara1=k("Niágara", 1),
                tio=k("tío", 2), america=k("América", 2), construirla=k("construirla", 2),
                anio=k("1895", 3), inauguro=k("inauguró", 3), central=k("central", 3), alterna=k("alterna", 3),
                dentro=k("Dentro", 4), agua=k("agua", 4), cae=k("cae", 4), pozo=k("pozo", 4), metros=k("40", 4), empuja4=k("empuja", 4),
                palas=k("palas", 4), turbina4=k("turbina", 4),
                eje=k("eje", 5), larguisimo=k("larguísimo", 5), imanes5=k("imanes", 5), cobre5=k("cables", 5),
                iman6=k("imán", 6), cobre6=k("cobre", 6), empuja6=k("empuja", 6), electrones=k("electrones", 6), corriente6=k("corriente", 6),
                al7=k("Al", 7), corriente7=k("corriente", 7), buffalo=k("Buffalo", 7), kilometros=k("40", 7),
                escribio=k("escribió", 8), treinta=k("Treinta", 8), ideas=k("ideas", 8), realidad=k("realidad", 8), niagara8=k("Niágara", 8),
                hoy=k("Hoy", 9), casa=k("casa", 9), mismo=k("mismo", 9), imanes9=k("imanes", 9), giran=k("giran", 9), cobre9=k("cables", 9),
                manda=k("Mándaselo", 10), sueno=k("sueño", 10))


def sfx_track(path):
    from engine import sfx
    sr = sfx.SR
    out = np.zeros(int((END + 1) * sr))
    T = times()

    def put(name, t0, dur, g=1.0, fade=0.08, start=0.0, rate=1.0):
        x = sample(name, sr)[int(start * sr):]
        if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)   # (más agudo y más corto)
        x = x[:max(1, int(dur * sr))].copy()
        fi = min(len(x), int(0.004 * sr)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade * sr)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        sfx.mix(out, x, max(0.0, t0), g)

    # PROVISIONAL (5-12): efectos elegidos de la biblioteca a falta de la voz y de ver la vista previa; se ajustan con ella.
    # 1 «De niño, Nikola Tesla imaginó una rueda gigante movida por las cataratas del Niágara.»
    put("robo_banco/chorro", 0.0, 2.4, 0.20, 0.6)                               # primer fotograma: el agua cayendo sobre la rueda
    put("magisterio/madera", T["rueda"] - 0.04, 1.0, 0.16, 0.3)                 # la rueda de madera cruje al girar
    put("avion/nubes", T["cataratas"] - 0.05, 1.3, 0.14, 0.4)                  # la cámara se aparta: la catarata entera
    # 2 «Y le dijo a su tío que iría a América a construirla.»
    put("magisterio/lapiz", T["tio"] - 0.3, 1.2, 0.16, 0.3)                     # la rueda se vuelve dibujo de líneas
    put("avion/construye", T["construirla"] - 0.04, 1.3, 0.18, 0.35)            # el dibujo se arma pieza a pieza
    # 3 «En 1895 se inauguró allí una central gigante con su sistema de corriente alterna.»
    put("medicina/numero", T["anio"] - 0.02, 0.6, 0.18, 0.2)                    # «1895»
    put("gta6/edificios", T["central"] - 0.05, 1.3, 0.16, 0.4)                  # la central junto al río
    put("lanzamiento/tap", T["alterna"] + 0.02, 0.06, 0.16, 0.03)               # «• CORRIENTE ALTERNA»
    # 4 «Dentro, el agua del río cae por un pozo de más de 40 metros y empuja las palas de una turbina.»
    put("robot_neuronas/despiece", T["dentro"] - 0.04, 1.0, 0.18, 0.3)          # el edificio se corta por la mitad
    put("robo_banco/chorro", T["cae"] - 0.05, 2.4, 0.18, 0.5)                   # el agua baja por la tubería
    put("cripto/contador", T["pozo"], T["metros"] - T["pozo"] + 0.2, 0.12, 0.12)   # contador «40 m»
    put("avion/ventilador", T["palas"] - 0.05, 1.2, 0.16, 0.35)                 # la turbina empieza a girar
    # 5 «La turbina mueve un eje larguísimo, y el eje, unos imanes enormes junto a cables de cobre.»
    put("avion/whoosh_largo", T["eje"] - 0.05, 1.2, 0.18, 0.3)                  # la cámara sube por el eje
    put("robot_neuronas/zumbido", T["imanes5"] - 0.05, 1.9, 0.14, 0.5)          # el generador gira (zumbido)
    put("lanzamiento/tap", T["cobre5"] + 0.02, 0.06, 0.16, 0.03)                # «• COBRE»
    # 6 «Cada vez que un imán pasa junto al cobre, empuja sus electrones: eso es la corriente.»
    put("avion/onda", T["iman6"] - 0.04, 0.8, 0.16, 0.3)                        # el imán pasa junto a la bobina
    put("economia/puntos", T["electrones"] - 0.04, 0.8, 0.16, 0.25)             # los electrones se empujan
    put("economia/linea", T["corriente6"] - 0.03, 0.7, 0.16, 0.25)              # salen en fila: la corriente
    # 7 «Al año siguiente, esa corriente llegó hasta Buffalo, a unos 40 kilómetros.»
    put("avion/aire", T["al7"] - 0.05, 0.8, 0.12, 0.3)                          # viento sobre la nieve, de noche
    put("avion/cifra", T["al7"] + 0.1, 0.5, 0.14, 0.2)                          # «1896»
    put("robo_banco/bombillas", T["buffalo"] - 0.03, 1.0, 0.16, 0.3)            # se encienden las luces de Buffalo
    put("tapas/medidor", T["kilometros"] - 0.3, 0.9, 0.12, 0.2)                 # contador «40 km»
    # 8 «Tesla escribió: “Treinta años después, vi mis ideas hechas realidad en el Niágara”.»
    put("robo_banco/chorro", T["escribio"] - 0.3, 2.4, 0.12, 0.6)               # las cataratas al amanecer
    put("lanzamiento/papel", T["escribio"] - 0.02, 0.8, 0.14, 0.3)              # la frase escrita
    put("robot_neuronas/monta", T["realidad"] - 0.03, 0.6, 0.18, 0.25)          # la rueda soñada se vuelve la turbina de verdad
    # 9 «Hoy, la mayor parte de la electricidad de tu casa sale de lo mismo: imanes que giran junto a cables de cobre.»
    put("medicina/lampara", T["hoy"] - 0.03, 0.6, 0.18, 0.2)                    # la lámpara se enciende
    put("avion/whoosh", T["casa"] - 0.04, 0.6, 0.18, 0.2)                       # la cámara entra por el enchufe
    put("avion/motor", T["imanes9"] - 0.05, 2.0, 0.12, 0.6)                     # el generador de hoy girando
    put("lanzamiento/tap", T["cobre9"] + 0.02, 0.06, 0.16, 0.03)                # «• COBRE»
    # 10 «Mándaselo a quien todavía tiene un sueño de niño.»
    put("lanzamiento/mensaje", T["manda"] - 0.05, 0.6, 0.20, 0.25)
    put("robo_banco/chorro", END - 2.0, 2.0, 0.16, 0.3)                         # vuelve la rueda bajo la catarata: enlaza con el principio
    sfx.write(path, out, drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "niagara.mp4")):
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
