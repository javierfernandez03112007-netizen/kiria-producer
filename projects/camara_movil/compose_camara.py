"""Compone «Tu móvil empieza a hacer la foto antes de que pulses el botón»: fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30)
+ subtítulos palabra a palabra en Impact + la voz de Javi (ElevenLabs, Danny, ajustada con ajustar_voz.py) + efectos SOLO de la biblioteca del canal
(projects/*/assets/sfx), uno por suceso y cortados cuando el suceso termina. Sin música. Los instantes salen de la voz (tiempos.json) y son los
mismos que web/historia.js (buildTiempos, salida).

    python3 ajustar_voz.py && python3 env_voz.py
    python3 compose_camara.py [--test t1 t2 …] [--sfx]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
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
END = LINES[-1]["end"] + 1.2                                # como en web/historia.js (T.end)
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


# ---------------------------------------------------------------- subtítulos (Impact; la palabra clave en amarillo como la marca de la app, o en rojo)
GO, R, WH = "#FFD54A", "#FF5A4E", "#F2F4F6"
_K = {1: {"antes": GO, "pulses": GO},
      2: {"cuál": GO, "guarda?": GO},
      3: {"sensor": GO, "uña:": GO, "12": R, "profesional.": GO},
      4: {"grano": R, "movida.": R},
      5: {"sin": GO, "parar…": GO, "tirando.": R},
      6: {"últimas:": GO, "8": GO, "larga": GO},
      7: {"nítidas": GO, "oscuras;": R, "clara": GO, "movida.": R},
      8: {"encima": GO, "píxel": GO, "24": GO, "millones,": GO, "segundo.": GO},
      9: {"Ninguna": R, "9:": R, "nueva,": GO, "mejor": GO},
      10: {"Mándaselo": GO, "megapíxeles.": GO}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None
# en el centro (entre las fotos de arriba y el móvil de abajo); en el sensor (frase 3), más abajo
SUB_Y0, SUB_SENSOR = int(os.environ.get("SUB_Y0", 1000)), int(os.environ.get("SUB_SENSOR", 1380))


def compose(fi):
    t = fi / FPS
    img = cv2.imread(os.path.join(FRAMES, f"f{fi:05d}.jpg"))
    if img.shape[1] != W: img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    img = img.astype(np.float32) / 255
    c = next((c for c in SUBS.chunks if c["t0"] <= t < c["t1"]), None)
    SUBS.y = SUB_SENSOR if c is not None and LINES[2]["start"] - 0.1 <= c["t0"] < LINES[2]["end"] else SUB_Y0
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
    """Los mismos instantes que web/historia.js (buildTiempos)."""
    k = lambda w, li, n=1: at(w, li, n)
    T = dict(foto=k("foto", 1), antes=k("antes", 1), pulses=k("pulses", 1), boton=k("botón.", 1), cual=k("cuál", 2), final=k("final", 2),
             sensor=k("sensor", 3), una=k("uña:", 3), n12=k("12", 3), camara=k("cámara", 3), profesional=k("profesional.", 3),
             con4=k("Con", 4), poca=k("poca", 4), grano=k("grano", 4), movida4=k("movida.", 4),
             mientras=k("mientras", 5), fotos5=k("fotos", 5), tirando=k("tirando.", 5),
             pulsar=k("pulsar,", 6), ultimas=k("últimas:", 6), larga6=k("larga", 6), despues=k("después.", 6),
             cortas=k("cortas", 7), larga7=k("larga,", 7), coloca=k("coloca", 8), encima=k("encima", 8), pulso=k("pulso", 8), movido=k("movido,", 8),
             compara=k("compara", 8), pixel=k("píxel", 8), n24=k("24", 8), millones=k("millones,", 8), segundo=k("segundo.", 8),
             guardas=k("guardas?", 9), ninguna=k("Ninguna", 9), foto9=k("foto", 9), mejor=k("mejor", 9), manda=k("Mándaselo", 10))
    T["d1"] = (LINES[1]["end"] + LINES[2]["start"]) / 2 + 0.06
    T["d2"] = (LINES[2]["end"] + LINES[3]["start"]) / 2
    return T


def salida(T, k):                                  # web/historia.js, salida(k)
    A = [-0.12, 0.5, T["foto"], T["antes"], T["pulses"], T["boton"]]
    return A[k] if k < len(A) else T["fotos5"] + (k - len(A)) * 0.26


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

    # B1 el móvil hace fotos solo (cada foto que sale: un clic de obturador) · B2 se ordenan y la marca amarilla las recorre
    for k in range(6):
        put("gafas/clic", max(0.0, salida(T, k)) - 0.02, 0.12, 0.34, 0.04)
    put("lanzamiento/desliza", T["cual"] - 0.05, 0.4, 0.26, 0.15)
    a, b = T["cual"] + 0.3, T["final"] - 0.1
    for i in range(6):
        put("lanzamiento/tap", a + i * (b - a) / 6.999, 0.06, 0.2, 0.03)
    # la vuelta al móvil hasta la lente y el fundido a negro
    put("economia/whoosh_largo", T["final"] - 0.1, T["d1"] - T["final"] + 0.3, 0.2, 0.4)
    # B3 el sensor (web/sensor.js, storyParams): el módulo se desmonta, entramos en el chip, corte a la uña, las 12 casillas una a una
    # (cada una un poco más aguda) y las etiquetas; al final, de vuelta
    put("robot_neuronas/despiece", T["sensor"] - 0.04, 1.0, 0.22, 0.3)
    put("cerradura/zambullida", T["sensor"] + 0.96, 0.7, 0.18, 0.25)
    put("medicina/pop", T["una"], 0.3, 0.26, 0.1)
    for i in range(12):
        put("magisterio/pop", T["n12"] + 0.04 + i * 1.38 / 12, 0.1, 0.15 + 0.004 * i, 0.04, rate=1 + 0.035 * i)
    put("lanzamiento/tarjeta", T["camara"] - 0.05, 0.3, 0.2, 0.1)
    put("robo_banco/vuelve", T["d2"] - 0.35, 0.5, 0.18, 0.2)
    # B4 una foto sola: se oscurece, le sale grano, y al lado la movida
    put("lanzamiento/tarjeta", T["con4"] - 0.1, 0.3, 0.26, 0.1)
    put("quimica/apagado", T["poca"] - 0.02, 0.5, 0.18, 0.25)
    put("robot_neuronas/estatica", T["grano"] - 0.03, 0.4, 0.14, 0.2)
    put("lanzamiento/desliza", T["movida4"] - 0.1, 0.4, 0.26, 0.15)
    # B5 la ráfaga sin parar (un clic por foto, cada vez más bajo) y las viejas que se van tirando
    k = 6
    while salida(T, k) < T["pulsar"]:
        put("gafas/clic", salida(T, k) - 0.02, 0.1, 0.26 - 0.008 * (k - 6), 0.04); k += 1
    put("ade/papeles", T["tirando"] - 0.05, 0.6, 0.14, 0.3)
    # B6 el botón, las 8 últimas a su sitio y la larga
    put("avion/clic", T["pulsar"] - 0.04, 0.12, 0.4, 0.05)
    put("magisterio/tarjeta", T["ultimas"] - 0.05, 0.3, 0.24, 0.1)
    put("gafas/barrido", T["larga6"] - 0.05, 0.4, 0.24, 0.15)
    # B7 corta frente a larga
    put("gafas/cambio", T["cortas"] - 0.3, 0.4, 0.2, 0.15)
    put("lanzamiento/tap", T["cortas"], 0.06, 0.2, 0.03)
    put("lanzamiento/tap", T["larga7"], 0.06, 0.2, 0.03)
    # B8 las nueve una encima de otra, el pulso las descoloca, se alinean; el zum hasta los píxeles y el contador
    put("magisterio/tarjeta", T["coloca"], 0.3, 0.24, 0.1)
    put("cerradura/flex", T["pulso"] - 0.05, 0.4, 0.16, 0.2)
    put("cerradura/alineado", T["movido"] + 0.05, 0.5, 0.22, 0.2)
    put("economia/whoosh", T["compara"] - 0.05, 0.6, 0.2, 0.25)
    put("cripto/contador", T["n24"] - 0.05, T["segundo"] - T["n24"] + 0.15, 0.16, 0.15)
    put("robo_banco/vuelve", T["millones"] + 0.25, 0.5, 0.16, 0.2)
    # B9 las nueve se deshacen, sale la foto nueva y baja a la miniatura de la app
    put("quimica/apagado", T["ninguna"] - 0.05, 0.5, 0.16, 0.25)
    put("medicina/hallazgo", T["foto9"] - 0.1, 0.7, 0.24, 0.3)
    put("economia/whoosh", T["mejor"] - 0.02, 0.6, 0.18, 0.25)
    put("gafas/clic", T["mejor"] + 0.72, 0.1, 0.22, 0.04)
    # B10
    put("lanzamiento/mensaje", T["manda"] - 0.05, 0.6, 0.2, 0.25)
    sfx.write(path, out, drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "camara_movil.mp4")):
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
