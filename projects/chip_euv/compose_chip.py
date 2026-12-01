"""Compone «Así funciona: el chip» (la máquina EUV): fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) + subtítulos palabra a palabra en
Impact + la voz de Javi (su MP3 de ElevenLabs, Danny, ajustado con ajustar_voz.py) + efectos SOLO de la biblioteca del canal (projects/*/assets/sfx,
hechos con ElevenLabs), uno por suceso y cortados cuando el suceso termina. Sin música. Los instantes salen de la voz (tiempos.json), con los mismos
desplazamientos que web/src/34_story.js (buildTimes).

    python3 ajustar_voz.py && python3 env_voz.py
    ./render_local.sh 0 N          (o la vista previa: N=1306 ./render_prev.sh)
    python3 projects/chip_euv/compose_chip.py [--test t1 t2 …] [--sfx]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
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
_K = {1: {"350": GO, "millones": GO, "euros:": GO, "50.000": GO, "gotas": WH},
      2: {"chip": GO, "empresa": R},
      3: {"arena:": GO, "silicio": WH, "cristal": GO, "obleas.": GO},
      4: {"láser": R, "aplasta": WH, "otro": R, "plasma.": GO},
      5: {"espejos": GO, "Alemania,": WH, "décima": GO, "milímetro.": GO},
      6: {"circuito": GO, "capa": WH, "transistores": GO, "uña.": R},
      7: {"empresa?": R, "30": GO, "años": GO, "250": GO, "cajas.": WH},
      8: {"Mándaselo": GO}}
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
    T = dict(n350=k("350", 1), euros=k("euros:", 1), maquina=k("máquina…", 1), dispara=k("dispara", 1), n50=k("50.000", 1), segundo=k("segundo.", 1),
             chip=k("chip", 2), final=k("final,", 2), todo=k("Todo", 3), silicio=k("silicio", 3), crece=k("crece", 3), corta=k("corta", 3), obleas=k("obleas.", 3),
             dentro=k("Dentro,", 4), disparo=k("disparo", 4), aplasta=k("aplasta", 4), otro=k("otro", 4), plasma=k("plasma.", 4),
             luz=k("luz", 5), espejos=k("espejos", 5), lisos=k("lisos", 5), alemania=k("Alemania,", 5), decima=k("décima", 5),
             dibuja=k("dibuja", 6), capa=k("capa", 6), capa2=at("capa", 6, 2), miles=k("miles", 6), una=at("uña.", 6),
             por=k("¿Por", 7), n30=k("30", 7), maquina7=k("máquina", 7), n250=k("250", 7), cajas=k("cajas.", 7), manda=k("Mándaselo", 8))
    T["Z2"] = T["luz"] + 0.15; T["Z3"] = T["dibuja"] - 0.25; T["Z4"] = T["por"] - 0.2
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

    # 1: el contador del precio; se encienden las luces de la máquina; la cámara entra por la ventanilla; las gotas
    put("cripto/contador", 0.0, T["euros"] + 0.15, 0.22, 0.15)
    put("ade/letrero_on", T["maquina"], 0.8, 0.24, 0.25)
    put("avion/whoosh", T["dispara"] + 0.05, 0.7, 0.22, 0.25)
    put("magisterio/chispa", T["n50"] + 0.05, 0.6, 0.2, 0.2)
    # 2: las gotas forman el móvil; se da la vuelta; el chip brilla
    put("economia/brillo", T["segundo"] + 0.2, 1.0, 0.24, 0.35)
    put("avion/whoosh", T["chip"] - 0.05, 0.7, 0.2, 0.25)
    put("avion/ding", T["final"], 0.8, 0.22, 0.3)
    # 3: la arena cae; se funde; crece el lingote; el hilo corta; las obleas
    put("avion/humo", T["todo"] - 0.05, 1.2, 0.2, 0.4)
    put("quimica/vapor", T["silicio"], 1.0, 0.2, 0.35)
    put("avion/sube", T["crece"] - 0.1, 1.2, 0.2, 0.35)
    put("cerradura/metal", T["corta"] + 0.05, 0.6, 0.24, 0.2)
    put("quimica/vidrio", T["obleas"] + 0.2, 0.6, 0.22, 0.2)
    # 4: dentro de la máquina; primer disparo; se aplasta; segundo disparo; plasma
    put("avion/whoosh_largo", T["dentro"] - 0.2, 1.1, 0.2, 0.4)
    put("lanzamiento/laser", T["disparo"] + 0.12, 0.6, 0.24, 0.2)
    put("avion/impacto", T["disparo"] + 0.5, 0.5, 0.16, 0.2)
    put("lanzamiento/laser", T["otro"], 0.7, 0.32, 0.2)
    put("economia/brillo", T["otro"] + 0.4, 1.4, 0.3, 0.5)
    # 5: destello → espejos; rebota; Alemania; la lupa
    put("avion/whoosh", T["Z2"] - 0.1, 0.7, 0.24, 0.25)
    put("economia/ding", T["espejos"], 0.7, 0.18, 0.3)
    put("economia/ding", T["lisos"] + 0.1, 0.7, 0.16, 0.3)
    put("avion/brillo", T["alemania"] - 0.1, 1.0, 0.22, 0.35)
    put("avion/pop", T["decima"] - 0.1, 0.4, 0.24, 0.15)
    # 6: el haz baja a la oblea; capas; dentro de los transistores; la uña
    put("avion/whoosh", T["Z3"] - 0.05, 0.7, 0.22, 0.25)
    put("avion/clic", T["capa"], 0.3, 0.22, 0.1)
    put("avion/clic", T["capa2"], 0.3, 0.22, 0.1)
    put("avion/whoosh_largo", T["miles"], 1.1, 0.18, 0.4)
    put("avion/ding", T["una"] - 0.05, 0.8, 0.22, 0.3)
    # 7: la máquina se monta (30 años) y viaja en 250 cajas
    put("robot_neuronas/monta", T["Z4"] + 0.4, 1.2, 0.22, 0.35)
    put("cripto/contador", T["n30"] - 0.5, 1.4, 0.18, 0.2)
    put("avion/construye", T["n30"] + 0.6, 1.0, 0.2, 0.3)
    put("gafas/desmontar", T["maquina7"] - 0.05, 0.8, 0.22, 0.3)
    put("magisterio/madera_toc", T["n250"] - 0.6, 0.3, 0.2, 0.1)
    put("magisterio/madera_toc", T["n250"] - 0.1, 0.3, 0.22, 0.1)
    put("magisterio/madera_toc", T["n250"] + 0.4, 0.3, 0.22, 0.1)
    put("lanzamiento/caja", T["cajas"], 0.6, 0.26, 0.2)
    # 8: las cajas vuelan y forman el móvil
    put("avion/whoosh_largo", T["manda"], 1.1, 0.2, 0.4)
    put("economia/brillo", T["manda"] + 1.1, 1.2, 0.24, 0.4)
    sfx.write(path, out, drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "chip_euv.mp4")):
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
