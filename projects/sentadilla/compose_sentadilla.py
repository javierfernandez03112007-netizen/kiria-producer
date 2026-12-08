"""Compone «Sentadilla: ¿cuál de los dos?»: fotogramas 3D (out/frames, nombrados a 60 fps) + subtítulos palabra a palabra en Impact + la voz
de Javi (ElevenLabs, ajustada con ajustar_voz.py) + efectos de la biblioteca del canal, uno por suceso. Sin música.
Los instantes salen de la voz (tiempos.json): son las mismas marcas que web/historia.js y web/hud.js.

    python3 compose_sentadilla.py [salida.mp4]        (PASO=2 → vista previa a 30 fps con los fotogramas pares)
    python3 compose_sentadilla.py --test t1 t2 …       (fotogramas sueltos con subtítulos en out/ctest)
    python3 compose_sentadilla.py --sfx                (solo la pista de efectos)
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
from engine import sfx  # noqa: E402

W, H = 1080, 1920
PASO = int(os.environ.get("PASO", 1))            # 1: 60 fps; 2: vista previa a 30 fps (fotogramas pares)
FPS = 60 // PASO
LINES = json.load(open(os.path.join(ROOT, "tiempos.json")))
_HJS = open(os.path.join(ROOT, "web", "historia.js"), encoding="utf-8").read()
END = float(re.search(r"export const FIN = ([\d.]+);", _HJS).group(1))
N = int(round(END * FPS))
FRAMES = os.environ.get("FRAMES_DIR", os.path.join(ROOT, "out", "frames"))
AUDIO = os.path.join(ROOT, "assets", "voz.mp3")
WORDS = [dict(w, n=norm(w["w"]), line=i + 1) for i, l in enumerate(LINES) for w in l["words"]]


def at(word, line, k=1):
    c = 0
    for w in WORDS:
        if w["line"] == line and w["n"] == norm(word):
            c += 1
            if c == k:
                return w["start"]
    raise KeyError(word)


def fin_linea(line):
    return max(w["end"] for w in WORDS if w["line"] == line)


# ---------------------------------------------------------------- subtítulos (Impact; palabra clave en amarillo, el error en rojo, lo bien en verde)
GO, WH, RO, VE = "#FFD54A", "#F2F4F6", "#FF6B5E", "#4BE08A"
_K = {1: {"triple": GO, "glúteo": GO},
      2: {"tres": GO},
      3: {"cadera": GO, "rodilla": GO},
      4: {"fallo": RO},
      5: {"dentro": RO, "fuera": VE},
      6: {"punta": GO},
      7: {"Sí": VE, "cadera": GO, "espalda": GO},
      9: {"Cuántas": GO, "Mándaselo": GO}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None
SUB_Y0 = 1430


def init():
    global SUBS
    SUBS = Subs(LINES, KEY, {}, y=SUB_Y0, size=96, style="accent", accent=hex_bgr(WH), stroke=8, face="impact")
    # frase 8 («La perfecta: pies al ancho de hombros, …»): la escribe la escena (pastilla «✓ LA PERFECTA» y la lista que se va marcando)
    a, b = LINES[7]["words"][0]["start"], LINES[7]["words"][-1]["end"]
    SUBS.chunks = [c for c in SUBS.chunks if not (a <= c["words"][0]["start"] <= b)]
    # «…a medias.»: el rótulo «A MEDIAS» sale encima de A → el trozo queda «siempre se queda» y el «a medias» no se subtitula
    for i, c in enumerate(SUBS.chunks):
        if norm(c["words"][-1]["w"]) == "a" and i + 1 < len(SUBS.chunks) and norm(SUBS.chunks[i + 1]["words"][0]["w"]) == "medias":
            c["words"] = c["words"][:-1]
            c["t1"] = c["words"][-1]["end"] + 0.7
            del SUBS.chunks[i + 1]
            break
    # «¿Cuántas…» entra con el corte al plano de los dos (no encima de la lista del plano anterior)
    c2 = times()["c2"]
    for c in SUBS.chunks:
        if c["t0"] < c2 < c["t1"]: c["t0"] = c2


def compose(k):
    t = k / FPS
    img = cv2.imread(os.path.join(FRAMES, f"f{k * PASO:05d}.jpg"))
    if img.shape[1] != W: img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    img = img.astype(np.float32) / 255
    SUBS.draw(img, t, 1 - prog(t, END - 0.45, 0.3))              # el último subtítulo se va antes del último fotograma (bucle)
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()


# ---------------------------------------------------------------- efectos
SR = sfx.SR
_CACHE = {}


def sample(name):                                 # mono, sin el silencio del principio, pico a 0,5
    if name not in _CACHE:
        proj, nm = name.split("/")
        src = os.path.join(ROOT, "..", proj, "assets", "sfx", nm + ".mp3")
        raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).astype(np.float64); x = x / (np.abs(x).max() + 1e-9) * 0.5
        on = np.flatnonzero(np.abs(x) > 0.02); _CACHE[name] = x[max(0, on[0] - int(0.004 * SR)):] if len(on) else x
    return _CACHE[name]


def pitido(f, dur=0.13, g=0.5):
    """Pitido limpio de la cuenta atrás (seno con un poco de segundo armónico, ataque corto y cola breve)."""
    n = int(dur * SR); t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * f * t) + 0.18 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.003) * np.clip((dur - t) / 0.04, 0, 1)
    return y * g


def times():
    k = at
    T = dict(glu=k("glúteo", 1), cual=k("Cuál", 2), t3=fin_linea(2), el=k("El", 3), b=k("B", 3), hasta=k("hasta", 3), rodilla3=k("rodilla", 3),
             seg=k("Segunda", 4), meten=k("meten", 5), emp=k("Empújalas", 5), donde=k("donde", 5), pies5=k("pies", 5),
             ter=k("Tercera", 6), rodilla6=k("rodilla", 6), si=k("Sí", 7), frenas=k("frenas", 7), cadera7=k("cadera", 7), espalda7=k("espalda", 7),
             perf=k("perfecta", 8), pies8=k("pies", 8), hombros=k("hombros", 8), barra=k("barra", 8), pie8=k("pie", 8), abd=k("abdomen", 8),
             duro=k("duro", 8), hasta8=k("hasta", 8), abajo=k("abajo", 8), sin=k("sin", 8), espalda8=k("espalda", 8),
             cuant=k("Cuántas", 9), mand=k("Mándaselo", 9), medias=k("medias", 9))
    C = re.search(r"export const C1 = ([\d.]+), C2 = ([\d.]+);", _HJS)
    T["c1"], T["c2"] = float(C.group(1)), float(C.group(2))
    return T


def sfx_track(path):
    out = np.zeros(int((END + 1) * SR))
    T = times()

    def put(name, t0, dur=None, g=1.0, fade_=0.08, rate=1.0):
        x = sample(name)
        if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)   # (>1: más agudo y más corto)
        x = x[:max(1, int((dur or len(x) / SR) * SR))].copy()
        fi = min(len(x), int(0.004 * SR)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade_ * SR)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        sfx.mix(out, x, max(0.0, t0), g)

    # 1 «Diez semanas entrenando igual… y uno gana el triple de glúteo.»: el contador de semanas (2 → 10) y el pulso del glúteo
    for i in range(1, 10):
        sfx.mix(out, sfx.tick(i * 0.9), 0.45 + 0.1 * i, 0.55)
    put("lanzamiento/cifra", 1.35, g=0.20)                                       # «10 SEMANAS» (en rojo)
    put("medicina/latido", T["glu"] - 0.02, 0.8, 0.22, 0.25)                      # los dos glúteos laten
    # 2 «¿Cuál? Tienes tres segundos.» → la cuenta atrás 3 · 2 · 1
    put("cripto/pregunta", T["cual"] - 0.03, 0.9, 0.20, 0.3)                      # «PREGUNTA 1 / 3»
    d = (T["el"] - T["t3"]) / 3
    for i in range(3):
        sfx.mix(out, pitido(880, 0.13, 0.32), T["t3"] + i * d)
    # 3 «El B: baja hasta que la cadera pasa la rodilla.»
    put("quimica/ok", T["b"] - 0.02, g=0.26)                                      # B en verde
    put("economia/subida", T["b"] + 0.05, 0.75, 0.13, 0.25)                       # se llenan las barras
    put("lanzamiento/cifra", T["b"] + 0.6, g=0.22)                                # «×3»
    put("gafas/whoosh", T["c1"] - 0.06, 0.5, 0.12, 0.2)                           # corte a B
    put("economia/linea", T["c1"] + 0.05, 0.6, 0.14, 0.2)                         # la línea de la rodilla
    put("quimica/check", T["rodilla3"] + 0.02, g=0.28)                            # ✓ (la cadera ya está debajo)
    # 4 «Segunda: ¿ves el fallo en sus rodillas?»
    put("economia/whoosh_largo", 11.35, 1.1, 0.10, 0.4)                           # la cámara da la vuelta hasta delante
    put("cripto/pregunta", T["seg"] - 0.03, 0.9, 0.18, 0.3)                       # «PREGUNTA 2 / 3»
    put("cripto/aviso", 13.45, 0.6, 0.16, 0.2)                                    # aros rojos en las rodillas
    # 5 «Se le meten hacia dentro. Empújalas hacia fuera, hacia donde apuntan los pies.»
    put("avion/error", T["meten"] + 0.02, g=0.26)                                 # flechas rojas y ✗
    put("avion/flecha", T["emp"] + 0.0, g=0.24)                                   # flechas verdes hacia fuera
    put("economia/linea", T["donde"] + 0.0, 0.6, 0.12, 0.2)                       # rodilla → punta del pie
    put("quimica/check", T["pies5"] - 0.1, g=0.28)                                # ✓
    # 6 «Tercera: ¿la rodilla puede pasar la punta del pie?»
    put("economia/whoosh", 19.2, 0.6, 0.10, 0.2)                                  # la cámara se va de lado
    put("cripto/pregunta", T["ter"] - 0.03, 0.9, 0.18, 0.3)                       # «PREGUNTA 3 / 3»
    put("avion/brillo", T["rodilla6"] - 0.2, 1.0, 0.14, 0.4)                      # la pared de luz de la punta del pie
    # 7 «Sí. Si la frenas, cargas más la cadera y la espalda baja.»
    put("quimica/ok", T["si"] - 0.02, g=0.28)                                     # la pared se pone verde y ✓
    put("gafas/frenar", T["frenas"] - 0.12, 0.6, 0.22, 0.2)                       # la rodilla se queda atrás: frena
    put("cerradura/aviso", T["cadera7"] - 0.08, 0.6, 0.15, 0.2)                   # «+ CARGA» en la cadera
    put("lanzamiento/tap", T["espalda7"] + 0.05, g=0.18)                          # «ESPALDA BAJA»
    # 8 «La perfecta: pies al ancho de hombros, barra sobre el medio del pie, abdomen duro… y hasta abajo, sin redondear la espalda.»
    put("economia/medalla", T["perf"] - 0.08, g=0.22)                             # «✓ LA PERFECTA»
    put("economia/whoosh_largo", 27.0, 0.9, 0.09, 0.4)                            # la cámara va de frente
    put("economia/rotulador", T["pies8"] - 0.02, 0.6, 0.10, 0.2)                  # las guías hombro → pie
    put("economia/whoosh", 29.3, 0.6, 0.09, 0.2)                                  # la cámara va de lado
    put("economia/linea", T["barra"] + 0.1, 0.6, 0.12, 0.2)                       # la plomada barra → medio del pie
    put("magisterio/brillo", T["abd"] - 0.02, 0.8, 0.10, 0.3)                     # el abdomen se enciende
    put("lanzamiento/tap", T["abajo"] + 0.15, g=0.14)                             # «CUÁDRICEPS»
    put("lanzamiento/tap", T["abajo"] + 0.45, g=0.14)                             # «GLÚTEO MAYOR»
    put("economia/linea", T["sin"] + 0.1, 0.6, 0.10, 0.2)                         # la espalda recta
    for i, tb in enumerate([T["hombros"], T["pie8"], T["duro"], T["abajo"], T["espalda8"]]):
        put("quimica/check", tb - 0.03, g=0.26, rate=1.0 + 0.06 * i)              # cada punto de la lista, un poco más agudo
    # 9 «¿Cuántas has acertado? Mándaselo a quien siempre se queda a medias.»
    put("gafas/whoosh", T["c2"] - 0.06, 0.5, 0.12, 0.2)                           # corte a los dos
    put("cripto/pregunta", T["cuant"] - 0.02, 0.9, 0.20, 0.3)                     # «¿ ? / 3»
    put("magisterio/tarjeta", T["mand"] + 0.4, g=0.12)                            # vuelven las tarjetas
    put("medicina/fallo", T["medias"] - 0.1, g=0.22)                              # «A MEDIAS»
    sfx.write(path, out[: int(round(END * SR))], drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "sentadilla.mp4")):
    n = min(N, int(round(float(os.environ["HASTA"]) * FPS))) if os.environ.get("HASTA") else N   # HASTA=13: solo los 13 primeros s
    missing = [k for k in range(n) if not os.path.exists(os.path.join(FRAMES, f"f{k * PASO:05d}.jpg"))]
    if missing:
        sys.exit(f"faltan {len(missing)} fotogramas (p. ej. {[k * PASO for k in missing[:5]]})")
    os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
    sfxp = os.path.join(ROOT, "out", "sfx.wav")
    sfx_track(sfxp)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-i", AUDIO, "-i", sfxp, "-filter_complex",
           "[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[v];[2:a]volume=0.8[s];[v][s]amix=inputs=2:duration=first:normalize=0,volume=1.6dB,alimiter=limit=0.89:level=false[a]",
           "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", os.environ.get("PRESET", "medium"), "-crf", "20", "-maxrate", "7M", "-bufsize", "14M", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest", "-movflags", "+faststart", dst]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(int(os.environ.get("PROCS", 4)), initializer=init) as pool:
        for buf in pool.imap(compose, range(n), chunksize=8):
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
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        sfx_track(os.path.join(ROOT, "out", "sfx.wav")); print({k: round(v, 2) for k, v in times().items()})
    elif len(sys.argv) > 1:
        main(os.path.join(ROOT, sys.argv[1]))
    else:
        main()
