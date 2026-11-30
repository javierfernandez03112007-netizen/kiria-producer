"""Compone «29N: ¿y ahora qué?» (30-11-2026: Sánchez dimite como líder del PSOE; qué cambia si gobiernan PP y Vox):
fotogramas 3D a 60 fps (out/frames; los candidatos son sus FOTOS REALES en pantallas, ver ../elecciones_29n_ep1/retratos.py y FUENTES.md)
+ subtítulos en Impact (arriba; las siglas, en el color del partido; el tema de cada medida en ámbar y las medidas con los mismos dos colores
que en los demás capítulos: dorado y cian) + la voz de Javi (tempo 1,0) + efectos SOLO de la biblioteca de ElevenLabs del canal
(projects/*/assets/sfx). Sin música.

    python3 ajustar_voz.py && python3 env_voz.py
    (render → out/frames)
    python3 projects/elecciones_29n_ahora/compose_ahora.py [--test t1 t2 ...] [--sfx]
    HALF=1 python3 …/compose_ahora.py out/previa_30fps.mp4     (vista previa con solo los fotogramas pares)
"""
import json
import os
import subprocess
import sys
from multiprocessing import Pool

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.abspath(os.path.join(ROOT, ".."))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.fin_draw import prog, hex_bgr, chip, paste  # noqa: E402
from engine.subs import Subs, norm  # noqa: E402

FPS, W, H = 60, 1080, 1920
LINES = json.load(open(os.path.join(ROOT, "tiempos.json")))
END = LINES[-1]["end"] + 1.2
N = int(END * FPS)
FRAMES = os.environ.get("FRAMES_DIR", os.path.join(ROOT, "out", "frames"))
AUDIO = os.path.join(ROOT, "assets", "voz.mp3")
HALF = bool(os.environ.get("HALF"))                    # HALF=1: vista previa con solo los fotogramas pares (30 fps reales)
WORDS = [dict(w, n=norm(w["w"]), line=i + 1) for i, l in enumerate(LINES) for w in l["words"]]


def at(word, k=1, line=None):
    c = 0
    for w in WORDS:
        if (line is None or w["line"] == line) and w["n"] == norm(word):
            c += 1
            if c == k:
                return w["start"] - 0.03
    raise KeyError(word)


# ---------------------------------------------------------------- subtítulos: mismo trato en los cuatro capítulos (siglas en el color del partido; tema en ámbar; medidas en dorado y cian)
GO, R, WH, GR, CY, AM = "#FFD76A", "#FF5A4E", "#EEF2F6", "#7CF0A9", "#5CF2E6", "#FFB547"
PPC, PSC, VXC, FAC = "#4FA8F0", "#FF4A55", "#7ADB45", "#FF7A45"          # los colores de cada partido, algo aclarados para que se lean
_K = {1: {"sánchez": PSC, "dimite": R, "psoe": PSC, "pp": PPC, "vox": VXC, "184": GO, "diputados": GO, "cambia": AM},
      2: {"vox": VXC, "apoya": GO, "feijóo": PPC, "presidente": GO, "enero": GO},
      3: {"pp": PPC, "primer": GO, "año": GO, "trabajo": GO, "irpf": GO, "35": GO, "iva": CY, "cero": CY, "comida": CY, "básica": CY, "crisis": CY},
      4: {"vox": VXC, "menos": GO, "irpf": GO, "hijos": GO, "repatriar": CY, "situación": CY, "irregular": CY, "españoles": GO, "primero": GO, "ayudas": GO},
      5: {"pacto": AM, "abascal": VXC, "ministros": AM},
      6: {"sánchez": PSC, "psoe": PSC, "gestora": R, "acta": GO, "diputado": GO},
      7: {"presidente": GO, "funciones": GO, "gobierno": CY, "nuevo": CY},
      8: {"mándaselo": GR}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None


def compose(fi):
    t = fi / FPS
    src = os.path.join(FRAMES, f"f{fi:05d}.jpg")
    if HALF and not os.path.exists(src):               # vista previa a 30 fps: si falta un fotograma impar, se repite el par anterior
        src = os.path.join(FRAMES, f"f{fi - fi % 2:05d}.jpg")
    img = cv2.imread(src).astype(np.float32) / 255
    SUBS.draw(img, t, 1 - prog(t, END - 0.5, 0.3))
    k = prog(t, NOTE_T[0], 0.3) * (1 - prog(t, NOTE_T[1], 0.3))       # aviso discreto cuando aparecen las fotos: es un plató virtual, no una imagen de un acto real
    if k > 0.01:
        rgb, a = NOTE
        paste(img, (rgb, a * k), W / 2, 196)
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()


def init():
    global SUBS, NOTE, NOTE_T
    NOTE = chip("Plató virtual · fotos reales de archivo", 30, "#DCE3EE", "#10141C", "bold")
    NOTE_T = (-0.3, at("diputados") + 0.3)      # desde el principio (ya se ve la foto de Sánchez) hasta que se ven las cuatro pantallas y el hemiciclo
    SUBS = Subs(LINES, KEY, {}, y=305, size=96, style="accent", accent=hex_bgr(WH), stroke=8, face="impact")   # algo más arriba de lo habitual (330): debajo empieza la pantalla de cada candidato


# ---------------------------------------------------------------- efectos: SOLO de la biblioteca de ElevenLabs del canal (projects/<vídeo>/assets/sfx),
# cada uno en el instante en que pasa la cosa y cortado cuando termina (con un fundido corto): no queda nada sonando de fondo.
_CACHE = {}


def sample(name, sr):                             # mono 48 kHz, sin el silencio del principio, pico a 0,5
    if name not in _CACHE:
        proj, n = name.split("/")
        raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", os.path.join(PROJ, proj, "assets", "sfx", n + ".mp3"), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                             capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).astype(np.float64)
        x = x / (np.abs(x).max() + 1e-9) * 0.5
        on = np.flatnonzero(np.abs(x) > 0.02)
        _CACHE[name] = x[max(0, on[0] - int(0.004 * sr)):] if len(on) else x
    return _CACHE[name]


def sfx_track(path):
    from engine import sfx
    sr = sfx.SR
    out = np.zeros(int((END + 1) * sr))

    def put(name, t0, dur, g=1.0, fade=0.08, start=0.0):
        x = sample(name, sr)
        if t0 < 0:
            start, t0 = start - t0, 0.0
        x = x[int(start * sr):][:max(1, int(dur * sr))].copy()
        fi = min(len(x), int(0.004 * sr)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade * sr)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        sfx.mix(out, x, max(0.0, t0), g)

    E = LINES[-1]["end"] + 1.2
    L = [l["start"] for l in LINES]; Le = [l["end"] for l in LINES]
    # 1: de cerca, el atril de Sánchez: con «dimite» cae el rótulo y se apaga su pantalla; se abre al hemiciclo: se encienden PP y Vox; 184; «¿qué te cambia?»
    put("avion/cae", at("dimite") + 0.02, 0.5, 0.3, 0.2)
    put("robo_banco/apagado", at("dimite") + 0.45, 0.7, 0.26, 0.3)
    put("avion/whoosh_largo", at("psoe") + 0.35, 1.1, 0.2, 0.4)
    put("ade/letrero_on", at("pp") - 0.05, 0.6, 0.22, 0.25)
    put("ade/letrero_on", at("vox") - 0.05, 0.6, 0.22, 0.25)
    put("avion/cifra", at("184") - 0.1, 0.6, 0.3, 0.2)
    put("avion/pregunta", at("cambia") - 0.25, 0.95, 0.28, 0.3)
    # 2: el haz de luz de Vox al PP; el calendario de enero
    put("avion/whoosh", at("apoya") - 0.12, 0.6, 0.26, 0.25)
    put("magisterio/carpeta", at("enero") - 0.12, 0.5, 0.28, 0.15)
    # 3: el atril del PP: la nómina (IRPF 0 %) y la cesta (IVA 0 %)
    put("lanzamiento/papel", at("primer") - 0.08, 0.6, 0.26, 0.2)
    put("avion/ding", at("irpf") - 0.05, 0.7, 0.24, 0.3)
    put("avion/tap", at("35") - 0.1, 0.3, 0.24, 0.1)
    put("avion/pop", at("iva") - 0.12, 0.4, 0.28, 0.15)
    put("lanzamiento/voltea", at("cero") - 0.08, 0.5, 0.28, 0.15)
    for i in range(4):
        put("avion/tap", at("comida") - 0.15 + 0.08 * i, 0.25, 0.18 + 0.03 * i, 0.1)
    # 4: el atril de Vox: el IRPF y los hijos; el avión; el podio y el «1.º»
    put("avion/pop", at("menos") - 0.12, 0.4, 0.28, 0.15)
    for i in range(3):
        put("avion/tap", at("hijos") - 0.35 + 0.12 * i, 0.25, 0.2 + 0.03 * i, 0.1)
    put("avion/jet", at("repatriar") - 0.05, 1.8, 0.2, 0.6)
    put("avion/pop", at("españoles") - 0.12, 0.4, 0.28, 0.15)
    put("economia/medalla", at("primero") - 0.1, 0.7, 0.28, 0.25)
    put("economia/moneda_sola", at("ayudas") - 0.05, 0.7, 0.24, 0.3)
    # 5: «dependerá del pacto»: otra vez el haz; «¿ministros?»
    put("avion/whoosh", at("pacto") - 0.12, 0.6, 0.24, 0.25)
    put("avion/pregunta", at("ministros") - 0.12, 0.95, 0.28, 0.3)
    # 6: vuelta al atril de Sánchez: el cartel de la gestora; el acta, que se queda sin recoger
    put("avion/whoosh_largo", L[5] - 0.15, 1.1, 0.18, 0.4)
    put("ade/letrero_on", at("gestora") - 0.12, 0.8, 0.26, 0.3)
    put("lanzamiento/papel", at("acta") - 0.15, 0.6, 0.26, 0.2)
    put("cerradura/denegado", at("acta") + 0.45, 0.45, 0.26, 0.15)
    # 7: «en funciones»: el reloj de arena (corre la arena hasta el final)
    put("lanzamiento/tictac", at("sigue") - 0.1, max(1.0, at("nuevo") + 0.4 - at("sigue")), 0.2, 0.4)
    # 8: mándaselo; se abre a las cuatro y vuelve al atril de Sánchez (bucle)
    put("lanzamiento/enviado", at("mándaselo") - 0.05, 0.6, 0.3, 0.25)
    put("avion/whoosh_largo", at("mándaselo") + 0.3, 1.1, 0.2, 0.4)
    put("avion/whoosh", E - 0.95, 0.6, 0.2, 0.25)
    sfx.write(path, out, drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "elecciones_29n_ahora.mp4")):
    missing = [i for i in range(N) if (i % 2 == 0 or not HALF) and not os.path.exists(os.path.join(FRAMES, f"f{i:05d}.jpg"))]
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
        sfx_track(os.path.join(ROOT, "out", "sfx.wav"))
    elif len(sys.argv) > 1:
        main(os.path.join(ROOT, sys.argv[1]))
    else:
        main()
