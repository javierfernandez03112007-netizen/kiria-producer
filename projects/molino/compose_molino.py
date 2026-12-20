"""Compone «El niño del molino»: fotogramas 3D (out/frames a 60 fps) + subtítulos palabra a palabra en Impact + la voz de Javi
(ElevenLabs, Danny v4, ajustada con ajustar_voz.py → assets/voz.mp3) + efectos de la biblioteca del canal (projects/*/assets/sfx), uno por
suceso, cortados al terminar. Sin música. La escena va con el reloj de la voz (no hay reloj propio): los efectos salen de las mismas marcas
que web/planos.js (tiempos.json y los segundos fijos de cada plano).

    python3 compose_molino.py [--test t1 t2 …] [--sfx] [--audio]      (FRAMES_DIR=… FPS_IN=30 para una vista previa a 30 fps)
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

FPS, W, H = int(os.environ.get("FPS_IN", 60)), 1080, 1920
LINES = json.load(open(os.path.join(ROOT, "tiempos.json")))
END = LINES[-1]["end"] + 1.0                                   # 53,085 s: 1 s de imagen tras la última palabra (el último fotograma enlaza con el 0)
N = int(round(END * FPS))
FRAMES = os.environ.get("FRAMES_DIR", os.path.join(ROOT, "out", "frames"))
AUDIO = os.path.join(ROOT, "assets", "voz.mp3")
WORDS = [dict(w, n=norm(w["w"]), line=i + 1) for i, l in enumerate(LINES) for w in l["words"]]
SR = sfx.SR


def at(word, line, k=1):
    c = 0
    for w in WORDS:
        if w["line"] == line and w["n"] == norm(word):
            c += 1
            if c == k:
                return w["start"]
    raise KeyError(word)


# ---------------------------------------------------------------- subtítulos (Impact; la palabra clave en amarillo)
GO, WH = "#FFD54A", "#F2F4F6"
_K = {1: {"luz": GO, "bici": GO},
      2: {"hambruna": GO},
      3: {"solo": GO, "biblioteca": GO},
      4: {"molino": GO, "electricidad": GO},
      5: {"chatarra": GO},
      6: {"sola": GO},
      7: {"dinamo": GO, "imán": GO},
      8: {"bombilla": GO},
      9: {"intenté": GO, "conseguí": GO},
      10: {"bolsillo": GO},
      11: {"Mándaselo": GO}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None
SUB_Y0 = int(os.environ.get("SUB_Y0", 1430))     # en el tercio de abajo: los rótulos de la escena no bajan de ahí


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
    """Los sucesos de la imagen: las mismas cuentas que web/planos.js (segundos del vídeo)."""
    F = [None] + [l["start"] for l in LINES]
    return dict(
        rota=3.1, colegio=4.3, dinero=5.42, hambruna=6.75,
        malawi=8.15, william=10.0,
        saca=13.72, tapa=14.78, popup=15.34, aspasC=15.55, idea=16.5,
        chatarra=18.0, tubo=19.8, ventilador=20.85, troncos=22.15, nudos=22.95, labici=at("bici", 5) + 0.2,
        viento=24.45, empuja=at("empuja", 6),
        cadena=30.15, rueda=31.08, dinamo=32.6, abre=33.45, iman=34.15, corriente=35.95, enciende=at("enciende", 8),
        ano=39.47, foco=40.0, intente=at("intenté", 9), consegui=at("conseguí", 9),
        movil=46.32, pantalla=46.8, baja=47.55, mandaselo=at("Mándaselo", 11), F=F)


def sfx_track(path):
    out = np.zeros(int((END + 1) * SR))
    T = marcas()

    def put(name, t0, dur, g=1.0, fade_=0.08, rate=1.0, fin=0.004):
        x = sample(name)
        if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
        x = x[:max(1, int(dur * SR))].copy()
        fi = min(len(x), int(fin * SR)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade_ * SR)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        sfx.mix(out, x, max(0.0, t0), g)

    # 1 · el molino girando con la bombilla encendida (viento suave); «BICI ROTA»
    put("avion/aire", 0.0, 0.84, 0.08, 0.5, fin=0.25)
    put("lanzamiento/tap", T["rota"], 0.3, 0.10, 0.1)
    # 2 · sin colegio, sin dinero (la lata vacía), hambruna (viento seco sobre el maíz)
    put("lanzamiento/tap", T["colegio"], 0.3, 0.10, 0.1)
    put("cerradura/metal", T["dinero"] - 0.02, 0.5, 0.08, 0.2)
    put("gafas/aire", T["hambruna"] - 0.1, 0.84, 0.12, 0.4, fin=0.15)
    # 3 · la biblioteca: «MALAWI · 2002», «WILLIAM»
    put("lanzamiento/cifra", T["malawi"], 0.45, 0.12, 0.15)
    put("lanzamiento/tap", T["william"], 0.3, 0.09, 0.1)
    # 4 · el libro sale de la estantería, se abre, se despliega el molino de papel, giran sus aspas y se enciende la bombilla («ELECTRICIDAD»)
    put("calle_ia/libros", T["saca"] - 0.05, 0.8, 0.12, 0.3)
    put("magisterio/libro", T["tapa"] - 0.02, 0.6, 0.14, 0.2)
    put("magisterio/papel", T["popup"] - 0.02, 0.5, 0.12, 0.2)
    put("avion/helice", T["aspasC"], 0.8, 0.06, 0.3, rate=1.25, fin=0.1)
    put("avion/ding", T["idea"] - 0.01, 0.84, 0.13, 0.3)
    # 5 · la chatarra; el tubo se parte por la mitad; las aspas del ventilador; los troncos se levantan y se atan; la bici
    put("cerradura/clunk", T["chatarra"] - 0.02, 0.6, 0.12, 0.2)
    put("cerradura/rasca", T["tubo"] - 0.05, 0.6, 0.11, 0.2)
    put("robot_neuronas/monta", T["ventilador"] + 0.4, 0.63, 0.12, 0.2)
    put("robo_banco/madera", T["troncos"] + 0.05, 0.73, 0.14, 0.25)
    put("magisterio/madera_toc", T["nudos"], 0.4, 0.10, 0.15)
    put("avion/servo", T["labici"], 0.5, 0.08, 0.2)
    # 6 · «VIENTO»: la ráfaga empuja las aspas y arrancan (una sola vez, sin zumbido de motor)
    put("avion/aire", T["viento"] - 0.1, 0.84, 0.14, 0.4, fin=0.12)
    put("avion/helice", T["empuja"] + 0.05, 0.94, 0.10, 0.5, rate=0.85, fin=0.25)
    # 7 · la cadena, la rueda, la dinamo (zumbido), se abre la carcasa, el imán; la corriente baja por el cable
    put("robot_neuronas/servo", T["cadena"] - 0.02, 0.6, 0.09, 0.2)
    put("economia/giro", T["rueda"], 0.5, 0.10, 0.2)
    put("robot_neuronas/zumbido", T["dinamo"], 0.85, 0.10, 0.3, fin=0.1)
    put("gafas/desmontar", T["abre"] - 0.02, 0.7, 0.12, 0.25)
    put("avion/onda", T["iman"], 0.8, 0.10, 0.3)
    put("gta6/fibra", T["corriente"], 1.3, 0.12, 0.4)
    # 8 · la bombilla parpadea y se enciende
    put("robo_banco/bombillas", T["enciende"] - 0.02, 1.0, 0.16, 0.3)
    # 9 · «2007», el foco del escenario, la frase en inglés y la gente (aplauso corto tras «lo conseguí»)
    put("lanzamiento/cifra", T["ano"] + 0.05, 0.45, 0.12, 0.15)
    put("promo_web/focos", T["foco"] - 0.03, 0.9, 0.14, 0.3)
    put("lanzamiento/palabra", T["intente"] - 0.05, 0.45, 0.10, 0.15)
    put("lanzamiento/palabra", T["consegui"] - 0.05, 0.45, 0.11, 0.15)
    put("ade/multitud", T["consegui"] + 0.45, 1.25, 0.10, 0.6, fin=0.2)
    # 10 · el libro se encoge hasta ser un móvil y se enciende su pantalla; la biblioteca baja y la cámara sube
    put("lanzamiento/absorbe", T["movil"] - 0.02, 0.6, 0.12, 0.2)
    put("lanzamiento/pantalla", T["pantalla"] - 0.02, 0.6, 0.10, 0.2)
    put("avion/whoosh_largo", T["baja"] - 0.05, 1.1, 0.10, 0.4)
    # 11 · «Mándaselo»; de vuelta al molino del principio (bucle)
    put("lanzamiento/enviado", T["mandaselo"] + 0.02, 0.6, 0.12, 0.2)
    sfx.write(path, out[: int(round(END * SR))], drive=1.0, level=0.9)


def mezcla(dst):
    """Voz (−15 LUFS) + efectos → AAC (para --audio y para el vídeo)."""
    sfxp = os.path.join(ROOT, "out", "sfx.wav")
    sfx_track(sfxp)
    return sfxp


FILTRO = ("[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[v];[2:a]volume=0.8[s];"
          "[v][s]amix=inputs=2:duration=first:normalize=0,volume=1.6dB,alimiter=limit=0.89:level=false[a]")


def main(dst=os.path.join(ROOT, "out", "molino.mp4")):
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
        sfx_track(os.path.join(ROOT, "out", "sfx.wav")); print({k: (round(v, 2) if isinstance(v, float) else v) for k, v in marcas().items() if k != "F"})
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
