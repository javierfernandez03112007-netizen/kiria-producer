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
SUB_Y0, SUB_TOP = int(os.environ.get("SUB_Y0", 520)), 230


def compose(fi):
    t = fi / FPS
    img = cv2.imread(os.path.join(FRAMES, f"f{fi:05d}.jpg"))
    if img.shape[1] != W: img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    img = img.astype(np.float32) / 255
    # debajo de los contadores de neón (que van arriba); en la cuadrícula (frase 7) arriba del todo, porque el «85» en 3D ocupa el centro
    c = next((c for c in SUBS.chunks if c["t0"] <= t < c["t1"]), None)
    SUBS.y = SUB_TOP if c is not None and LINES[6]["start"] - 0.1 <= c["t0"] < LINES[6]["end"] else SUB_Y0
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
    k = lambda w, li, n=1: at(w, li, n)
    T = dict(decimos=k("décimos", 1), ganarias=k("ganarías", 1), premios=k("premios…", 1), perderias=k("perderías", 1), n1400=k("1.400", 1),
             cuanto=k("¿Cuánto", 2), tu=k("tu", 2), bombo=k("bombo", 3), n100k=k("100.000", 3), cada3=k("cada", 3), n2050=k("2.050", 3),
             de4=k("De", 4), n20=k("20", 4), n14=k("14", 4), n6=k("6", 4), loterias=k("Loterías,", 4), gordo=k("Gordo:", 5), n400k=k("400.000", 5),
             pero5=k("pero", 5), hacienda=k("Hacienda", 5), n72k=k("72.000.", 5), toca=k("Toca", 6), n100k6=k("100.000:", 6), con6=k("con", 6),
             anos=k("años.", 6), n85=k("85", 7), no7=k("no", 7), ni=k("ni", 7), cuanto8=k("¿Cuánto", 8), media=k("media,", 8), n13=k("13", 8),
             pero8=k("pero", 8), otro=k("otro.", 8), manda=k("Mándaselo", 9))
    # cortes (como web/src/30_story.js, buildTimes)
    T.update(c1=T["n2050"] - 0.14, c2=T["de4"] - 0.2, c5=T["gordo"] - 0.2, c4=T["cuanto8"] - 0.22, c3=T["manda"] - 0.22)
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

    # B1 la montaña: nieve de décimos, el contador que sube, el brillo de «todos los premios», el neón que pasa a rojo y la caída
    put("ade/papeles_vuelan", 0.0, 1.8, 0.18, 0.5)
    put("cripto/contador", 0.0, T["decimos"] + 0.3, 0.16, 0.2)
    put("economia/brillo", T["ganarias"] - 0.1, 1.0, 0.24, 0.4)
    put("ade/letrero_on", T["perderias"] - 0.08, 0.5, 0.2, 0.15)
    put("economia/caida", T["perderias"] + 0.05, 1.0, 0.24, 0.4)
    # B2 se apaga el teatro y tu décimo vuela hacia ti; la etiqueta
    put("robo_banco/apagado", 7.6, 0.6, 0.22, 0.25)
    put("economia/whoosh", 8.05, 1.2, 0.26, 0.4)
    put("tapas/etiqueta", T["tu"] - 0.05, 0.5, 0.16, 0.2)
    # B3 polvo de oro al bombo, las bolas que ruedan, el letrero
    put("medicina/dorado", 9.85, 0.8, 0.22, 0.3)
    put("magisterio/macarrones", 10.25, 1.2, 0.24, 0.5)
    put("ade/letrero_on", T["n100k"] - 0.12, 0.45, 0.16, 0.15)
    # B4 la bola cae en la copa; las 2.050 copias en cascada
    put("magisterio/madera_toc", 13.58, 0.4, 0.34, 0.15)
    put("ade/papeles", T["n2050"] - 0.05, 1.4, 0.24, 0.4)
    # B5 tu décimo se hace monedas, se apilan, y se separan 14 y 6
    put("medicina/dorado", T["de4"] + 0.05, 0.7, 0.2, 0.3)
    put("economia/monedas_caen", T["de4"] + 0.2, 1.0, 0.28, 0.35)
    put("economia/resbalan", T["n14"] - 0.05, 0.55, 0.22, 0.2)
    put("economia/resbalan", T["n6"] - 0.05, 0.55, 0.2, 0.2)
    # B6 sube el Gordo, la cifra, y Hacienda se lleva su parte
    put("ade/ascensor", T["c5"] + 0.03, 0.95, 0.2, 0.3)
    put("economia/precio_sube", T["n400k"] - 0.05, 0.75, 0.22, 0.25)
    put("economia/caida", T["n72k"] - 0.05, 0.65, 0.22, 0.3)
    # B7 sale el mar de bolas, se enciende la de oro, las hojas del calendario
    put("magisterio/macarrones_cuenco", 27.72, 1.0, 0.26, 0.4)
    put("medicina/hallazgo", 28.5, 0.6, 0.26, 0.25)
    put("robo_banco/calendario", T["con6"] + 0.05, 0.8, 0.22, 0.3)
    put("robo_banco/calendario", T["con6"] + 1.2, 0.8, 0.18, 0.3)
    # B8 caen los décimos a la cuadrícula, sale el «85», se apagan los que no ganan y se encienden los que sí
    put("ade/papeles", 33.4, 1.1, 0.22, 0.4)
    put("lanzamiento/solido", T["n85"] - 0.1, 0.6, 0.28, 0.25)
    put("quimica/apagado", T["no7"] - 0.05, 0.9, 0.22, 0.3)
    put("economia/brillo", T["ni"] - 0.05, 1.0, 0.18, 0.4)
    # B9 tu décimo sube, se hace monedas, se deshacen 7, el foco busca a otro y las monedas vuelan hasta él
    put("economia/whoosh", T["cuanto8"] + 0.05, 1.0, 0.2, 0.4)
    put("economia/monedas_caen", T["media"] + 0.05, 0.9, 0.26, 0.35)
    put("medicina/dorado", T["n13"] + 0.3, 0.8, 0.2, 0.3)
    put("promo_web/focos", T["pero8"] - 0.02, 0.6, 0.22, 0.25)
    put("cripto/monedas", T["pero8"] + 0.1, 1.5, 0.24, 0.4)
    # B10 vuelta a la montaña
    put("ade/papeles_vuelan", T["c3"] + 0.05, 1.5, 0.16, 0.5)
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
