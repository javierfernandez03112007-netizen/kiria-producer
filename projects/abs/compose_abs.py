"""Compone «El ABS»: fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) + subtítulos palabra a palabra en Impact + la voz de
Javi (ElevenLabs, ajustada con ajustar_voz.py) + efectos SOLO de la biblioteca del canal (projects/*/assets/sfx), uno por suceso y cortados cuando
el suceso termina. Sin música. Los instantes salen de la voz (tiempos.json): son las mismas marcas que web/historia.js.

    python3 compose_abs.py [--test t1 t2 …] [--sfx]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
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
END = LINES[-1]["end"] + 1.2                                # como en web/historia.js (FIN = 49,4)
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


# ---------------------------------------------------------------- subtítulos (Impact; la palabra clave en amarillo, lo malo en rojo)
GO, R, WH = "#FFD54A", "#FF5A4E", "#F2F4F6"
_K = {1: {"golpe": R, "vibra": GO, "soltando": GO, "15": GO, "segundo": GO},
      2: {"vibra": GO, "final": GO},
      3: {"bloqueada": R, "arrastra": R, "no": R, "volante": GO},
      4: {"ABS": GO, "prohibido": R, "1994": GO},
      5: {"corona": GO, "sensor": GO, "dientes": GO},
      6: {"golpe": R, "ordenador": GO, "bloquearse": R},
      7: {"válvula": GO, "presión": GO, "girar": GO, "apretar": GO},
      8: {"temblor": GO, "bomba": GO, "pie": GO},
      9: {"pisa": GO, "fondo": GO, "sueltes": R, "esquiva": GO},
      10: {"Mándaselo": GO, "vibra": GO}}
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
    return dict(golpe=k("golpe", 1), vibra1=k("vibra", 1), soltando=k("soltando", 1), freno=k("freno", 1), quince=k("15", 1), segundo=k("segundo", 1),
                vibra2=k("vibra", 2), final=k("final", 2),
                bloqueada=k("bloqueada", 3), arrastra=k("arrastra", 3), no=k("no", 3), volante3=k("volante", 3),
                abs=k("ABS", 4), evita=k("evita", 4), formula=k("Fórmula", 4), prohibido=k("prohibido", 4), ano=k("1994", 4),
                rueda5=k("rueda", 5), corona=k("corona", 5), sensor=k("sensor", 5), cuenta=k("cuenta", 5), pasar=k("pasar", 5),
                golpe6=k("golpe", 6), ordenador=k("ordenador", 6), bloquearse=k("bloquearse", 6),
                valvula=k("válvula", 7), quita=k("quita", 7), girar=k("girar", 7), apretar=k("apretar", 7),
                temblor=k("temblor", 8), bomba=k("bomba", 8), liquido=k("líquido", 8), pie8=k("pie", 8),
                pisa=k("pisa", 9), fondo=k("fondo", 9), sueltes=k("sueltes", 9), esquiva=k("esquiva", 9),
                manda=k("Mándaselo", 10))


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

    # 1 «Frenas de golpe, el pedal vibra… y es tu coche soltando el freno. Hasta 15 veces por segundo.»
    put("promo_web/frenazo", T["golpe"] - 0.04, 0.6, 0.30, 0.2)                 # la pinza muerde: chirrido corto
    put("robot_neuronas/zumbido", T["vibra1"] - 0.02, 0.7, 0.20, 0.25)          # el pedal tiembla
    put("cerradura/clunk", T["soltando"], 0.45, 0.20, 0.2)                      # la pinza suelta
    put("lanzamiento/tap", T["freno"] + 0.02, 0.06, 0.16, 0.03)                 # rótulo «PINZA DE FRENO»
    put("cripto/contador", T["quince"], T["segundo"] - T["quince"] + 0.2, 0.15, 0.12)   # contador 1 → 15
    # 2 «¿Y qué tienes que hacer tú cuando vibra? Al final te lo digo.»
    put("robot_neuronas/zumbido", T["vibra2"] - 0.02, 0.55, 0.16, 0.2)
    # 3 «Una rueda bloqueada se arrastra… y una rueda que se arrastra no obedece al volante.»
    put("gafas/frenar", T["bloqueada"] - 0.04, 0.6, 0.24, 0.2)                  # se bloquea
    put("cerradura/rasca_larga", T["arrastra"] - 0.05, 1.3, 0.13, 0.45)         # se arrastra sobre el agua
    put("avion/servo", T["no"] - 0.02, 0.6, 0.18, 0.25)                         # la rueda gira (y el coche sigue recto)
    put("lanzamiento/tap", T["volante3"] + 0.02, 0.06, 0.16, 0.03)              # rótulo «RUEDA GIRADA»
    # 4 «El ABS lo evita. Tan bien, que en la Fórmula 1 está prohibido desde 1994.»
    put("economia/impacto", T["abs"] - 0.02, 0.5, 0.20, 0.25)                   # rótulo «ABS»
    put("economia/whoosh", T["evita"] - 0.08, 0.5, 0.18, 0.2)                   # el coche se aparta de la valla
    put("promo_web/frenazo", T["formula"] - 0.05, 0.6, 0.26, 0.2)               # el fórmula bloquea la rueda
    put("avion/humo", T["formula"] + 0.25, 1.0, 0.16, 0.4)                      # y humea
    put("lanzamiento/cifra", T["ano"] - 0.02, 0.4, 0.20, 0.15)                  # «1994»
    # 5 «Cada rueda lleva una corona dentada y un sensor que cuenta sus dientes al pasar.»
    put("cerradura/whoosh", T["rueda5"] - 0.25, 0.5, 0.14, 0.2)
    put("lanzamiento/tap", T["corona"] + 0.02, 0.06, 0.16, 0.03)
    put("lanzamiento/tap", T["sensor"] + 0.02, 0.06, 0.16, 0.03)
    put("gafas/contador", T["cuenta"] + 0.02, T["pasar"] - T["cuenta"] + 0.5, 0.13, 0.15)
    # 6 «Si una se frena de golpe, el ordenador sabe que va a bloquearse.»
    put("gafas/frenar", T["golpe6"] - 0.04, 0.5, 0.18, 0.2)
    put("cerradura/aviso", T["bloquearse"] - 0.02, 0.5, 0.18, 0.2)
    # 7 «Y abre una válvula: le quita presión a esa rueda, la deja girar… y vuelve a apretar.»
    put("avion/clic", T["valvula"] - 0.02, 0.12, 0.30, 0.05)                    # la válvula se abre
    put("quimica/vapor", T["quita"] - 0.04, 0.8, 0.18, 0.3)                     # baja la presión
    put("economia/giro", T["girar"] - 0.04, 0.7, 0.18, 0.25)                    # el disco vuelve a girar
    put("cerradura/clunk", T["apretar"] - 0.02, 0.45, 0.28, 0.2)                # la pinza vuelve a morder
    # 8 «Y ese temblor es su bomba devolviendo el líquido de frenos… hacia tu pie.»
    put("robot_neuronas/zumbido", T["bomba"] - 0.05, 1.4, 0.18, 0.4)            # la bomba
    put("quimica/tuberias", T["liquido"] - 0.05, 1.2, 0.18, 0.4)                # el líquido por el tubo
    put("gafas/impacto", T["pie8"] - 0.02, 0.5, 0.24, 0.2)                      # el pedal golpea la suela
    # 9 «Así que, cuando vibre: pisa a fondo, no sueltes… y esquiva con el volante.»
    put("cerradura/clunk", T["fondo"] - 0.02, 0.45, 0.24, 0.2)                  # el pedal hasta el fondo
    put("robot_neuronas/zumbido", T["sueltes"] - 0.05, 0.7, 0.14, 0.3)          # sigue temblando
    put("economia/whoosh", T["esquiva"] - 0.06, 0.5, 0.18, 0.2)                 # gira y esquiva
    # 10 «Mándaselo a quien levanta el pie cuando el pedal vibra.»
    put("lanzamiento/mensaje", T["manda"] - 0.05, 0.6, 0.20, 0.25)
    sfx.write(path, out, drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "abs.mp4")):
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
