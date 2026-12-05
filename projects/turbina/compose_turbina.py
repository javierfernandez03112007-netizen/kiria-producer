"""Compone «La turbina»: fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) + subtítulos palabra a palabra en Impact + la voz de
Javi (ElevenLabs, ajustada con ajustar_voz.py) + efectos SOLO de la biblioteca del canal (projects/*/assets/sfx), uno por suceso y cortados cuando
el suceso termina. Sin música. Los instantes salen de la voz (tiempos.json): son las mismas marcas que web/historia.js.

    python3 compose_turbina.py [--test t1 t2 …] [--sfx]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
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


# ---------------------------------------------------------------- subtítulos (Impact; la palabra clave en amarillo, lo que quema en rojo)
GO, R, WH = "#FFD54A", "#FF5A4E", "#F2F4F6"
_K = {1: {"vuelas": GO, "motor": GO, "palas": GO, "fuego": R, "derretirlas": R},
      2: {"200": GO, "fusión": R, "funden": R, "final": GO},
      3: {"compresor": GO, "aprieta": GO, "queroseno": GO, "fuego": R, "turbina": GO},
      4: {"68": GO, "palas": GO, "Fórmula": GO, "1": GO},
      5: {"12.500": GO, "minuto": GO, "autobús": GO},
      6: {"cristal": GO, "horno": GO, "vacío": GO, "espiral": GO, "uno": GO},
      7: {"secreto": GO, "dentro": GO, "hueca": GO},
      8: {"aire": GO, "compresor": GO, "agujeros": GO, "milímetro": GO},
      9: {"capa": GO, "invisible": GO, "cerámica": GO, "fuego": R, "nunca": GO, "metal": GO},
      10: {"Mándaselo": GO, "miedo": R, "volar": GO}}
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
    """Las marcas de web/historia.js (segundos absolutos de cada palabra)."""
    k = lambda w, li, n=1: at(w, li, n)
    return dict(vuelas=k("vuelas", 1), motor=k("motor", 1), palas1=k("palas", 1), fuego1=k("fuego", 1), derretirlas=k("derretirlas", 1),
                doscientos=k("200", 2), fusion=k("fusión", 2), funden=k("funden", 2), final=k("final", 2),
                compresor=k("compresor", 3), aprieta=k("aprieta", 3), quema=k("quema", 3), queroseno=k("queroseno", 3), chorro=k("chorro", 3),
                girar=k("girar", 3), turbina=k("turbina", 3),
                sesenta=k("68", 4), palas4=k("palas", 4), esta=k("esta", 4), potencia=k("potencia", 4), formula=k("Fórmula", 4),
                giran=k("Giran", 5), doce=k("12.500", 5), minuto=k("minuto", 5), colgara=k("colgara", 5), autobus=k("autobús", 5),
                cristal=k("cristal", 6), metal6=k("metal", 6), crece=k("crece", 6), horno=k("horno", 6), vacio=k("vacío", 6), tubo=k("tubo", 6),
                espiral=k("espiral", 6), pasar=k("pasar", 6), uno=k("uno", 6),
                secreto=k("secreto", 7), dentro=k("dentro", 7), hueca=k("hueca", 7),
                corre=k("corre", 8), aire8=k("aire", 8), compresor8=k("compresor", 8), sale=k("sale", 8), agujeros=k("agujeros", 8),
                milimetro=k("milímetro", 8),
                envuelve=k("envuelve", 9), capa=k("capa", 9), invisible=k("invisible", 9), debajo=k("debajo", 9), ceramica=k("cerámica", 9),
                fuego9=k("fuego", 9), nunca=k("nunca", 9), metal9=k("metal", 9),
                manda=k("Mándaselo", 10), miedo=k("miedo", 10), volar=k("volar", 10))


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

    # 1 «Cuando vuelas, dentro del motor hay unas palas girando en un fuego que debería derretirlas.»
    put("avion/jet", 0.0, 1.25, 0.22, 0.3)                                      # primer fotograma: las palas en el fuego (rugido)
    put("avion/nubes", T["vuelas"] + 0.15, 0.8, 0.16, 0.3)                      # la ventanilla, en vuelo
    put("avion/whoosh", T["motor"] + 0.2, 0.6, 0.20, 0.2)                       # la cámara entra en el motor
    put("gafas/quemar", T["fuego1"] - 0.04, 0.8, 0.20, 0.3)                     # el fuego aprieta
    # 2 «Doscientos grados por encima de su punto de fusión. ¿Y por qué no se funden? Al final te lo digo.»
    put("lanzamiento/tap", T["fusion"] + 0.02, 0.06, 0.16, 0.03)                # la raya «PUNTO DE FUSIÓN»
    put("lanzamiento/cifra", T["doscientos"] + 0.9, 0.4, 0.18, 0.15)            # «+200 °C»
    # 3 «El compresor aprieta el aire, se quema con queroseno… y ese chorro de fuego hace girar la turbina.»
    put("avion/ventilador", T["compresor"] - 0.05, 1.0, 0.16, 0.3)              # los rotores giran
    put("gafas/aire", T["aprieta"] - 0.04, 0.8, 0.18, 0.3)                      # el aire se aprieta
    put("quimica/encendido", T["queroseno"] - 0.05, 1.1, 0.20, 0.35)            # prende la llama
    put("robo_banco/chorro", T["chorro"] - 0.05, 1.2, 0.14, 0.4)                # el chorro de fuego
    put("avion/giro", T["girar"] - 0.03, 0.5, 0.18, 0.2)                        # la turbina gira
    # 4 «Sesenta y ocho palas como esta, cada una con la potencia de un Fórmula 1.»
    put("gafas/contador", T["sesenta"], 0.73, 0.14, 0.12)                       # contador «68»
    put("lanzamiento/tap", T["potencia"] + 0.02, 0.06, 0.16, 0.03)              # rótulo «≈ 900 CV»
    # 5 «Giran doce mil quinientas veces por minuto: es como si de cada una colgara un autobús de dos pisos.»
    put("avion/helice", T["giran"] - 0.05, 0.9, 0.16, 0.3)                      # el disco acelera
    put("cripto/contador", T["doce"], T["minuto"] - T["doce"] + 0.2, 0.13, 0.12)   # contador hasta 12.500
    put("cerradura/metal", T["colgara"] - 0.03, 0.7, 0.16, 0.3)                 # el cable se tensa
    put("economia/impacto", T["autobus"] - 0.02, 0.7, 0.24, 0.3)                # el autobús queda colgado
    # 6 «Y cada pala es un solo cristal de metal: crece en un horno al vacío, por un tubo en espiral que deja pasar uno solo.»
    put("gafas/prisma", T["cristal"] - 0.04, 0.9, 0.16, 0.3)                    # los granos se funden en un cristal
    put("quimica/reactor", T["horno"] - 0.05, 1.0, 0.16, 0.35)                  # el horno
    put("quimica/crece", T["espiral"] - 0.05, T["uno"] - T["espiral"] + 0.4, 0.13, 0.3)   # los cristales crecen por la espiral
    put("avion/ding", T["uno"] - 0.02, 0.6, 0.14, 0.3)                          # pasa uno solo
    # 7 «Pero el secreto está dentro: la pala está hueca.»
    put("gafas/desmontar", T["dentro"] - 0.04, 1.0, 0.20, 0.3)                  # la pala se corta y se abre
    # 8 «Por dentro corre aire del compresor, y sale por agujeros de menos de un milímetro.»
    put("quimica/tuberias", T["aire8"] - 0.05, 1.4, 0.15, 0.4)                  # el aire por los canales
    put("avion/aire", T["sale"] - 0.03, 0.8, 0.16, 0.3)                         # sale por los agujeros
    put("lanzamiento/tap", T["milimetro"] + 0.02, 0.06, 0.16, 0.03)             # rótulo «< 1 mm»
    # 9 «Ese aire la envuelve en una capa invisible, y debajo hay cerámica: el fuego nunca toca el metal.»
    put("gafas/aire", T["envuelve"] - 0.04, 0.8, 0.14, 0.3)                     # la capa de aire
    put("lanzamiento/tap", T["ceramica"] + 0.02, 0.06, 0.16, 0.03)              # rótulo «• CERÁMICA»
    put("gafas/quemar", T["fuego9"] - 0.04, 0.8, 0.16, 0.3)                     # el fuego se aparta
    # 10 «Mándaselo a quien le da miedo volar.»
    put("lanzamiento/mensaje", T["manda"] - 0.05, 0.6, 0.20, 0.25)
    put("avion/whoosh_largo", END - 1.1, 1.0, 0.18, 0.3)                        # la cámara entra en el motor: vuelve a empezar
    sfx.write(path, out, drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "turbina.mp4")):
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
