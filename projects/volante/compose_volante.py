"""Compone «El volante sin barra»: fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) + subtítulos palabra a palabra en
Impact + la voz de Javi (ElevenLabs, Danny v4, 17-12, ajustada con ajustar_voz.py) + efectos de la biblioteca del canal (projects/*/assets/
sfx), uno por suceso, cortados al terminar. Sin música. Los subtítulos salen de la voz (tiempos.json); los efectos, de las mismas marcas que
web/planos.js, que van en segundos de la escena (web/tiempos_escena.json) y se pasan al vídeo con el reloj (reloj.py → web/reloj.json).

    python3 compose_volante.py [--test t1 t2 …] [--sfx] [--audio]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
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
from engine import sfx  # noqa: E402
sys.path.insert(0, ROOT)
import reloj  # noqa: E402

FPS, W, H = int(os.environ.get("FPS_IN", 60)), 1080, 1920
LINES = json.load(open(os.path.join(ROOT, "tiempos.json")))
RELOJ = json.load(open(os.path.join(ROOT, "web", "reloj.json")))
END = RELOJ["fin_video"]                                       # 42,05 s (la escena, 46,55 s: en las pausas va más deprisa)
N = int(round(END * FPS))
FRAMES = os.environ.get("FRAMES_DIR", os.path.join(ROOT, "out", "frames"))
AUDIO = os.path.join(ROOT, "assets", "voz.mp3")
WORDS = [dict(w, n=norm(w["w"]), line=i + 1) for i, l in enumerate(LINES) for w in l["words"]]
ESCENA = json.load(open(os.path.join(ROOT, "web", "tiempos_escena.json")))
WORDS_ESCENA = [dict(w, n=norm(w["w"]), line=i + 1) for i, l in enumerate(ESCENA) for w in l["words"]]
SR = sfx.SR


def at(word, line, k=1, words=None):
    c = 0
    for w in (words or WORDS):
        if w["line"] == line and w["n"] == norm(word):
            c += 1
            if c == k:
                return w["start"]
    raise KeyError(word)


def video(o):
    """segundo de la escena → segundo del vídeo"""
    return reloj.Sinv(o, RELOJ["tramos"])


# ---------------------------------------------------------------- subtítulos (Impact; la palabra clave en amarillo)
GO, WH = "#FFD54A", "#F2F4F6"
_K = {1: {"desconectado": GO, "volante": GO, "ruedas": GO},
      2: {"falla": GO},
      3: {"barra": GO, "acero": GO},
      4: {"no": GO, "existe": GO},
      5: {"mando": GO, "consola": GO, "cuánto": GO},
      6: {"ordenador": GO, "motor": GO},
      7: {"cruzas": GO, "manos": GO},
      8: {"doble": GO, "otra": GO, "sigue": GO},
      9: {"atrás": GO, "frenando": GO, "separado": GO},
      10: {"Mándaselo": GO, "loco": GO}}         # «fiarías» en blanco: dos claves seguidas no se separan y juntaba las dos frases
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None
SUB_Y0 = int(os.environ.get("SUB_Y0", 1430))     # en el tercio de abajo: los rótulos de la escena van arriba y la pieza en el centro


def compose(fi):
    t = fi / FPS
    img = cv2.imread(os.path.join(FRAMES, f"f{fi:05d}.jpg"))
    if img.shape[1] != W: img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    img = img.astype(np.float32) / 255
    SUBS.draw(img, t, 1 - prog(t, END - 0.5, 0.3))               # el último subtítulo se va antes del último fotograma (bucle)
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()


def init():
    global SUBS
    SUBS = Subs(LINES, KEY, {}, y=SUB_Y0, size=96, style="accent", accent=hex_bgr(WH), stroke=8, face="impact",
                seguido=True)                # Danny lee sin pausas: el trozo cambia de golpe y no se come la última palabra
    # «menos de media vuelta»: la escena ya lo escribe en grande («MEDIA VUELTA», con el arco y «170°»): sin subtítulo abajo, para no
    # leerlo dos veces (y el texto 3D va justo a la altura de los subtítulos)
    a, b = at("menos", 7), LINES[6]["words"][-1]["end"]
    SUBS.chunks = [c for c in SUBS.chunks if not (a - 0.01 <= c["words"][0]["start"] <= b)]


# ---------------------------------------------------------------- efectos (biblioteca del canal: projects/<vídeo>/assets/sfx/<nombre>.mp3)
_CACHE = {}


def sample(name):                                  # mono, sin el silencio del principio, pico a 0,5
    if name not in _CACHE:
        proj, nm = name.split("/")
        src = os.path.join(ROOT, "..", proj, "assets", "sfx", nm + ".mp3")
        raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).astype(np.float64); x = x / (np.abs(x).max() + 1e-9) * 0.5
        on = np.flatnonzero(np.abs(x) > 0.02); _CACHE[name] = x[max(0, on[0] - int(0.004 * SR)):] if len(on) else x
    return _CACHE[name]


def marcas():
    """Los sucesos de la imagen (las mismas cuentas que preparar() de web/planos.js, en segundos de la escena) → segundos del vídeo."""
    M = lambda w, li, k=1: at(w, li, k, WORDS_ESCENA)
    T = dict(burst=M("desconectado", 1) + 0.05, falla=M("falla", 2) + 0.04,
             lineas=M("coche", 3) + 0.02, barra=M("barra", 3) - 0.02,
             este=M("este", 4) + 0.12, polvo=M("ya", 4) + 0.02,
             mando=M("mando", 5) + 0.04, vuelve=M("consola", 5) + 0.62, lectura=M("solo", 5) - 0.05,
             cable=M("ordenador", 6) - 0.25, ecu=M("ordenador", 6), abre=M("lee", 6) - 0.10, motor=M("motor", 6), gira6=M("gira", 6),
             fantasma=M("aparcar", 7) - 0.1, tope1=M("tope", 7, 1), barre=M("tope", 7, 1) + 0.12, menos=M("menos", 7), media=M("media", 7) - 0.15,
             falla8=M("falla", 8) + 0.04, doble=M("doble", 8) - 0.05, corta=M("corta", 8) + 0.06, sigue=M("sigue", 8),
             corta2=M("fallara", 9) + 0.10, vuelve9=M("puede", 9) - 0.30, atras=M("ruedas", 9),
             frenos=[M("frenando", 9) + 0.05, M("cada", 9), M("rueda", 9) + 0.12, M("separado", 9) + 0.05],
             endereza=M("fiarías", 10), mandaselo=M("Mándaselo", 10),
             whoosh6=21.70, whoosh7=28.15)          # los vuelos de cámara de las claves 21,55 → 22,45 y 27,60 → 28,30 de web/planos.js
    return {k: ([video(x) for x in v] if isinstance(v, list) else video(v)) for k, v in T.items()}


def sfx_track(path):
    out = np.zeros(int((END + 1) * SR))
    T = marcas()

    def put(name, t0, dur, g=1.0, fade_=0.08, rate=1.0):
        x = sample(name)
        if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
        x = x[:max(1, int(dur * SR))].copy()
        fi = min(len(x), int(0.004 * SR)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade_ * SR)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        sfx.mix(out, x, max(0.0, t0), g)

    # 1–2 · gancho: «desconectado» → ráfaga de luz por el cable; «¿Y si falla?» → la línea parpadea y se apaga dos veces
    put("lanzamiento/laser", T["burst"] - 0.02, 0.6, 0.20, 0.2)
    put("ade/letrero_off", T["falla"] - 0.04, 0.8, 0.22, 0.3)
    # 3 · el coche se dibuja con líneas de luz; la barra de acero baja del volante; (las ruedas giran con ella: sin sonido propio)
    put("robot_neuronas/dibujo", T["lineas"] - 0.02, 1.2, 0.14, 0.4)
    put("cerradura/metal", T["barra"] - 0.02, 0.7, 0.16, 0.3)
    # 4 · «En este»: un destello recorre el coche; «ya no existe»: la barra se deshace en polvo
    put("economia/brillo", T["este"] - 0.02, 0.8, 0.14, 0.3)
    put("avion/humo", T["polvo"] - 0.03, 1.0, 0.16, 0.4)
    # 5 · el escáner: volante → mando; mando → volante; la lectura del ángulo
    put("gafas/barrido", T["mando"] - 0.02, 0.7, 0.15, 0.25)
    put("gafas/barrido", T["vuelve"] - 0.02, 0.42, 0.13, 0.15, rate=0.9)
    put("gafas/contador", T["lectura"] + 0.10, 0.73, 0.12, 0.12)                # los grados aparecen junto al anillo
    # 6 · el cable crece hasta el ordenador; su rótulo; se abre y se encienden los chips; el motor gira (zumbido) hasta que giran las ruedas
    put("gta6/fibra", T["cable"] - 0.02, 0.9, 0.16, 0.3)
    put("lanzamiento/tap", T["ecu"] + 0.02, 0.06, 0.16, 0.03)                    # rótulo «• ORDENADOR»
    put("quimica/encendido", T["abre"] - 0.02, 1.0, 0.13, 0.35)
    put("robot_neuronas/zumbido", T["motor"] - 0.03, T["gira6"] + 0.25 - T["motor"], 0.14, 0.4)
    # el vuelo del eje al sitio del conductor (claves 21,55 → 22,45 de web/planos.js)
    put("economia/whoosh_largo", T["whoosh6"], 0.9, 0.09, 0.4)
    # 7 · el volante fantasma de un coche normal da vueltas de tope a tope; este: del tope izquierdo al derecho (el arco), «MEDIA VUELTA»
    put("magisterio/peonza", T["fantasma"], T["tope1"] - 0.30 - T["fantasma"], 0.12, 0.3, rate=1.3)
    put("cerradura/clunk", T["barre"] - 0.06, 0.4, 0.16, 0.2)                    # el tope de la izquierda
    put("economia/giro", T["barre"] + 0.02, 0.8, 0.16, 0.25)                     # media vuelta hasta el otro tope
    put("lanzamiento/cifra", T["media"] + 0.02, 0.5, 0.18, 0.15)                 # «170°» y «MEDIA VUELTA»
    # 8 · la cámara pasa por encima del volante; «¿Y si falla?»: el cable parpadea; «doble»: la otra caja, el otro cable y la batería;
    #     la cuchilla corta un cable (chispas); «la otra sigue»
    put("cerradura/whoosh", T["whoosh7"], 0.5, 0.10, 0.2)
    put("ade/letrero_off", T["falla8"] - 0.04, 0.8, 0.18, 0.3)
    put("cerradura/alineado", T["doble"] + 0.02, 0.7, 0.16, 0.2)
    put("magisterio/chispa", T["corta"] - 0.02, 0.6, 0.22, 0.2)
    put("quimica/ok", T["sigue"] - 0.02, 0.5, 0.18, 0.15)
    # 9 · el segundo corte (chispas) y el apagón; vuelve el coche y la cámara sube; la rueda de atrás gira (y su «10°»); los cuatro frenos
    put("magisterio/chispa", T["corta2"] - 0.02, 0.5, 0.22, 0.2)
    put("quimica/apagado", T["corta2"] + 0.08, 0.8, 0.12, 0.3)
    put("robot_neuronas/sube", T["vuelve9"] - 0.02, 1.0, 0.16, 0.35)
    put("avion/servo", T["atras"] - 0.03, 0.6, 0.18, 0.25)
    put("lanzamiento/cifra", T["atras"] + 0.30, 0.45, 0.15, 0.15)                # «10°»
    for k, (tf, r) in enumerate(zip(T["frenos"], (1.0, 1.06, 0.95, 1.03))):
        put("promo_web/frenazo", tf - 0.04, 0.35, 0.16 + 0.015 * k, 0.12, rate=r)
    # 10 · la cámara da la vuelta al coche; «Mándaselo»: los cables se recogen y el coche se apaga (vuelve el gancho)
    put("avion/whoosh_largo", T["endereza"] - 0.05, 1.2, 0.12, 0.4)
    put("lanzamiento/absorbe", T["mandaselo"] + 0.02, 0.6, 0.14, 0.2)
    sfx.write(path, out[: int(round(END * SR))], drive=1.0, level=0.9)


def mezcla(dst):
    """Voz (−15 LUFS) + efectos → AAC (para --audio y para el vídeo)."""
    sfxp = os.path.join(ROOT, "out", "sfx.wav")
    sfx_track(sfxp)
    return sfxp


FILTRO = ("[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[v];[2:a]volume=0.8[s];"
          "[v][s]amix=inputs=2:duration=first:normalize=0,volume=1.6dB,alimiter=limit=0.89:level=false[a]")


def main(dst=os.path.join(ROOT, "out", "volante.mp4")):
    missing = [i for i in range(N) if not os.path.exists(os.path.join(FRAMES, f"f{i:05d}.jpg"))]
    if missing:
        sys.exit(f"faltan {len(missing)} fotogramas (p. ej. {missing[:5]})")
    os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
    sfxp = mezcla(dst)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-i", AUDIO, "-i", sfxp, "-filter_complex", FILTRO,
           "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", os.environ.get("PRESET", "medium"), "-crf", "20", "-maxrate", "7M", "-bufsize", "14M", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-t", f"{END:.3f}", "-movflags", "+faststart", dst]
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
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        sfx_track(os.path.join(ROOT, "out", "sfx.wav")); print({k: (round(v, 2) if not isinstance(v, list) else [round(x, 2) for x in v]) for k, v in marcas().items()})
    elif len(sys.argv) > 1 and sys.argv[1] == "--audio":
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        sfxp = mezcla(None)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo:d={END:.3f}", "-i", AUDIO, "-i", sfxp,
                        "-filter_complex", FILTRO, "-map", "[a]", "-c:a", "aac", "-b:a", "192k", "-t", f"{END:.3f}",
                        os.path.join(ROOT, "out", "audio.m4a")], check=True)
        print("audio →", os.path.join(ROOT, "out", "audio.m4a"))
    elif len(sys.argv) > 1:
        main(os.path.join(ROOT, sys.argv[1]))
    else:
        main()
