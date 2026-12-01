"""Compone «Lotería de Navidad: ¿cuánto te devuelve de verdad tu décimo?»: fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30)
+ subtítulos palabra a palabra en Impact + la voz de Javi (ElevenLabs, Danny, ajustada con ajustar_voz.py) + efectos SOLO de la biblioteca del canal
(projects/*/assets/sfx), uno por suceso y cortados cuando el suceso termina. Sin música. Los instantes salen de la voz (tiempos.json).

    python3 ajustar_voz.py && python3 env_voz.py
    python3 compose_loteria.py [--test t1 t2 …] [--sfx]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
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
END = LINES[-1]["end"] + 1.2                                # como en web/src/90_tail.js
N = int(END * FPS)
FRAMES = os.environ.get("FRAMES_DIR", os.path.join(ROOT, "out", "frames"))
SFX_DIRS = [os.path.join(ROOT, "..", p, "assets", "sfx") for p in sorted(os.listdir(os.path.join(ROOT, ".."))) if os.path.isdir(os.path.join(ROOT, "..", p, "assets", "sfx"))]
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


# ---------------------------------------------------------------- subtítulos (Impact; en un vídeo gris, la palabra clave en dorado o en rojo)
GO, R, WH = "#FFC24A", "#FF5A4E", "#EEF2F6"
_K = {1: {"décimos": GO, "premios…": GO, "perderías": R, "1.400": R, "millones.": R},
      2: {"décimo?": GO},
      3: {"bombo": GO, "100.000": GO, "2.050": GO},
      4: {"20": GO, "14": GO, "premios.": GO, "6": R, "Estado.": R},
      5: {"Gordo:": GO, "400.000": GO, "Hacienda": R, "72.000.": R},
      6: {"100.000:": GO, "100.000": GO, "años.": GO},
      7: {"85": R, "nada:": R},
      8: {"13": GO, "otro.": R},
      9: {"Mándaselo": GO}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None
SUB_Y0 = int(os.environ.get("SUB_Y0", 480))


def compose(fi):
    t = fi / FPS
    img = cv2.imread(os.path.join(FRAMES, f"f{fi:05d}.jpg"))
    if img.shape[1] != W: img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    img = img.astype(np.float32) / 255
    # el primer trozo («350 millones de») va más abajo: a la altura normal se pisaba con el contador del precio, que sube por ahí en ese momento
    c = next((c for c in SUBS.chunks if c["t0"] <= t < c["t1"]), None)
    SUBS.y = SUB_Y0 if c is not None and c is SUBS.chunks[0] else 330
    SUBS.draw(img, t, 1 - prog(t, END - 0.5, 0.3))
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()


def init():
    global SUBS
    SUBS = Subs(LINES, KEY, {}, y=330, size=96, style="accent", accent=hex_bgr(WH), stroke=8, face="impact")


# ---------------------------------------------------------------- efectos (los mismos instantes que web/src/34_story.js, buildTimes)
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
    k = lambda w, li, d=0.0: at(w, li) + d
    T = dict(decimos=k("décimos", 1), ganarias=k("ganarías", 1), premios=k("premios…", 1), perderias=k("perderías", 1), n1400=k("1.400", 1),
             cuanto=k("¿Cuánto", 2), bombo=k("bombo", 3), n100k=k("100.000", 3), cada3=k("cada", 3), n2050=k("2.050", 3),
             n20=k("20", 4), n14=k("14", 4), n6=k("6", 4), gordo=k("Gordo:", 5), n400k=k("400.000", 5), hacienda=k("Hacienda", 5), n72k=k("72.000.", 5),
             toca=k("Toca", 6), con6=k("con", 6), anos=k("años.", 6), n85=k("85", 7), no7=k("no", 7), cuanto8=k("¿Cuánto", 8), n13=k("13", 8),
             pero8=k("pero", 8), manda=k("Mándaselo", 9))
    return T


def sfx_track(path):
    from engine import sfx
    sr = sfx.SR
    out = np.zeros(int((END + 1) * sr))
    T = times()

    def put(name, t0, dur, g=1.0, fade=0.08, start=0.0):
        x = sample(name, sr)[int(start * sr):][:max(1, int(dur * sr))].copy()
        fi = min(len(x), int(0.004 * sr)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade * sr)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        sfx.mix(out, x, max(0.0, t0), g)

    # (provisional: se ajusta a la historia definitiva)
    put("ade/papeles_vuelan", 0.0, 2.2, 0.2, 0.5)
    put("cripto/contador", T["decimos"] - 0.6, 1.3, 0.18, 0.2)
    put("economia/monedas_caen", T["ganarias"] + 0.1, 1.8, 0.24, 0.5)
    put("economia/caida", T["perderias"], 1.2, 0.22, 0.4)
    sfx.write(path, out, drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "loteria_navidad.mp4")):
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
