"""Compone «¿Y si tu dinero caducara?»: fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) + subtítulos palabra a palabra en
Impact + la voz de Javi (su MP3 de ElevenLabs, Danny, ajustado con ajustar_voz.py) + efectos SOLO de la biblioteca del canal (projects/*/assets/sfx,
hechos con ElevenLabs), uno por suceso y cortados cuando el suceso termina. Sin música. Los instantes salen de la voz (tiempos.json), con los mismos
desplazamientos que web/src/34_story.js (buildTimes).

    python3 ajustar_voz.py && python3 env_voz.py
    ./render_local.sh 0 N          (o la vista previa: N=1306 ./render_prev.sh)
    python3 projects/dinero_caduca/compose_dinero.py [--test t1 t2 …] [--sfx]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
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
_K = {1: {"caducara?": R}, 2: {"mes": GO, "1%.": GO}, 3: {"pueblo": WH, "prohibieron.": R}, 4: {"Austria,": WH, "1932.": GO},
      5: {"Wörgl": WH, "sello": GO, "1%": GO}, 6: {"Nadie": R, "mano": WH}, 7: {"calles,": WH, "alumbrado": WH, "puente.": GO},
      8: {"cuarto;": GO, "20%.": R}, 9: {"banco": WH, "central": WH, "juicio:": R, "crear": GO}, 10: {"1933,": GO, "prohibieron.": R},
      11: {"pierde": R, "inflación.": GO}, 12: {"bueno": GO, "malo": R}, 13: {"Mándaselo": GO, "colchón.": WH}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None


def compose(fi):
    t = fi / FPS
    img = cv2.imread(os.path.join(FRAMES, f"f{fi:05d}.jpg"))
    if img.shape[1] != W: img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    img = img.astype(np.float32) / 255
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
    T = dict(stamps=[k("mes", 2, 0.05), k("pierde", 2, 0.06), k("1%.", 2, 0.06)], reveal=k("pueblo", 3), C=k("Austria,", 4, -0.12), pay=k("pagaba", 5), stampW=k("sello", 5, 0.03),
             valer=k("valer.", 5), chain0=k("Nadie", 6), calles=k("calles,", 7), lamps=k("alumbrado", 7), bridge=k("puente.", 7, -0.45), quarter=k("bajó", 8), plus=k("20%.", 8),
             G=k("Entonces", 9), drop=k("1933,", 10), impact=k("prohibieron.", 10, 0.05), H=k("Hoy", 11), lose=k("pierde", 11), infl=k("inflación.", 11), ask=k("¿Ahorrar", 12),
             mattress=k("Mándaselo", 13), colchon=k("colchón.", 13))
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

    # 1–2: el billete se deshace; tres sellos (uno por mes)
    put("magisterio/papel", 0.0, 0.5, 0.18, 0.2)
    for s in T["stamps"]: put("magisterio/sello", s - 0.02, 0.45, 0.42, 0.15)
    # 3: el pueblo se enciende a lo lejos · 4: lo suelta y vuela
    put("robo_banco/bombillas", T["reveal"] + 0.2, 1.0, 0.22, 0.3)
    put("magisterio/avion", T["C"] + 0.05, 0.7, 0.36, 0.25)
    put("medicina/whoosh_largo", T["C"] + 0.9, 1.2, 0.2, 0.4)
    # 5: lo cobra el primero; el sello del mes; brilla («para valer»)
    put("magisterio/papel", T["pay"], 0.4, 0.3, 0.15)
    put("magisterio/sello", T["stampW"] - 0.02, 0.45, 0.42, 0.15)
    put("economia/brillo", T["valer"] - 0.05, 0.9, 0.26, 0.3)
    # 6: de mano en mano (un soplo por pase)
    t = T["chain0"]
    for i in range(5): put("gafas/whoosh", t + 0.02, 0.36, 0.22, 0.12); put("magisterio/papel", t + 0.36, 0.25, 0.14, 0.1); t += 0.53
    # 7: las losas de la calle, las farolas, el puente
    put("avion/construye", T["calles"] - 0.1, 0.9, 0.3, 0.3)
    put("ade/letrero_on", T["lamps"], 0.8, 0.28, 0.25)
    put("robo_banco/hormigon", T["bridge"] + 0.4, 0.8, 0.34, 0.25)
    put("lanzamiento/solido", T["bridge"] + 0.75, 0.6, 0.26, 0.2)
    # 8: uno de los cuatro se levanta y se va · en Austria aparece uno más
    put("robo_banco/pasos", T["quarter"] + 0.1, 1.0, 0.26, 0.3)
    put("economia/precio_sube", T["plus"] - 0.08, 0.8, 0.24, 0.25)
    # 9–10: el sello del banco central baja, cae y lo aplasta todo; se apagan las luces
    put("lanzamiento/tension", T["G"], 4.2, 0.18, 1.0)
    put("avion/cae", T["drop"] + 0.6, 1.0, 0.3, 0.2)
    put("lanzamiento/mazo", T["impact"] - 0.03, 1.0, 0.5, 0.3)
    put("robo_banco/hormigon", T["impact"] - 0.02, 0.8, 0.36, 0.3)
    put("robo_banco/apagado", T["impact"] + 0.12, 0.8, 0.3, 0.3)
    # 11: hoy: el billete pierde valor y encoge · 12: la pregunta · 13: el colchón
    put("medicina/latido", T["H"] + 0.05, 0.8, 0.3, 0.2)
    put("magisterio/papel", T["lose"] + 0.1, 0.5, 0.18, 0.2)
    put("economia/resbalan", T["infl"] - 0.05, 0.9, 0.22, 0.3)
    put("cripto/pregunta", T["ask"] + 0.3, 0.9, 0.2, 0.3)
    put("magisterio/carpeta", T["mattress"] + 0.25, 0.5, 0.3, 0.2)
    put("magisterio/papel", T["colchon"] - 0.25, 0.45, 0.24, 0.15)
    sfx.write(path, out, drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "dinero_caduca.mp4")):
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
