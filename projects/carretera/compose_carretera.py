"""Compone «La carretera que carga»: fotogramas 3D (out/frames a 60 fps) + subtítulos palabra a palabra en Impact + la voz de Javi
(ElevenLabs, Danny v4, ajustada con ajustar_voz.py → assets/voz.mp3) + efectos de la biblioteca del canal (projects/*/assets/sfx), uno por
suceso, cortados al terminar. Sin música. La escena va con el reloj de la voz: los efectos salen de las mismas marcas que web/planos.js
(tiempos.json y los segundos fijos de cada plano).

    python3 compose_carretera.py [--test t1 t2 …] [--sfx] [--audio]      (FRAMES_DIR=… FPS_IN=30 para una vista previa a 30 fps)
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
END = LINES[-1]["end"] + 1.0                                   # 68,276 s: 1 s de imagen tras la última palabra (el último fotograma enlaza con el 0)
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
_K = {1: {"carga": GO, "circulan": GO},
      2: {"enchufes": GO, "cable": GO},
      3: {"mejor": GO, "final": GO},
      4: {"bobinas": GO, "cobre": GO},
      5: {"caja": GO, "corriente": GO},
      6: {"campo": GO, "magnético": GO},
      7: {"atrapa": GO, "batería": GO},
      8: {"móvil": GO, "autopista": GO},
      9: {"enciende": GO, "apaga": GO},
      10: {"trescientos": GO, "kilovatios": GO},
      11: {"mejor": GO, "batería": GO},
      12: {"setenta": GO, "ligero": GO, "barato": GO},
      13: {"Japón": GO, "veintisiete": GO},
      14: {"Mándaselo": GO, "viajar": GO}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None
SUB_Y0 = int(os.environ.get("SUB_Y0", 1430))     # en el tercio de abajo: los rótulos de la escena van arriba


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
        carga=at("carga", 1), corte2=LINES[0]["end"], enchufes=at("enchufes", 2), lado=at("sin", 2, 2), pasa=7.96, cable=at("cable", 2),
        sube3=F[3] + 0.15, final=at("final", 3), picado=11.15,
        debajo=at("debajo", 4), asfalto=at("asfalto", 4), bobinas=at("bobinas", 4), detras4=at("detrás", 4),
        caja=at("caja", 5), manda=at("manda", 5), corriente5=at("corriente", 5),
        crea=at("crea", 6), atraviesa=at("atraviesa", 6),
        barrido7=at("coche", 7) - 0.1, frena=26.55, atrapa=at("atrapa", 7), convierte=at("convierte", 7), bateria7=at("batería", 7),
        movil=F[8], cargador=at("cargador", 8), plena=at("pero", 8) - 0.05,
        enciende=at("enciende", 9), apaga=at("apaga", 9),
        camion=F[10] + 0.4, latigazo=43.3, dar=at("dar", 10), masde=at("trescientos", 10), cargadores=at("cargadores", 10),
        mejor11=at("mejor", 11), barrido11=at("necesitaría", 11) - 0.15, bateria11=at("batería", 11),
        segun=at("según", 12), setenta=at("setenta", 12), ligero=at("ligero", 12), barato=at("barato", 12),
        japon=F[13], honda=at("Honda", 13), dos=at("dos", 13),
        mandaselo=at("Mándaselo", 14), baja14=65.4, F=F)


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

    # 1 · el coche a 90 km/h sobre la fila de bobinas; «FRANCIA · A10»; «CARGANDO»
    put("avion/whoosh_largo", 0.0, 1.0, 0.07, 0.5, fin=0.2)
    put("robot_neuronas/zumbido", 0.05, 0.8, 0.05, 0.4, fin=0.15)
    put("lanzamiento/tap", 0.15, 0.3, 0.09, 0.1)
    put("gafas/brillo", T["carga"] - 0.02, 0.6, 0.09, 0.2)
    # 2 · la rueda, el costado («SIN ENCHUFE»), el coche pasa junto a la cámara («SIN CABLE»)
    put("avion/whoosh", T["corte2"] - 0.05, 0.6, 0.09, 0.2)
    put("lanzamiento/palabra", T["enchufes"] - 0.03, 0.45, 0.09, 0.15)
    put("calle_ia/whoosh", T["pasa"] - 0.25, 0.7, 0.12, 0.25)
    put("lanzamiento/palabra", T["cable"] - 0.1, 0.45, 0.08, 0.15)
    # 3 · la cámara sube sobre los cuatro vehículos; «LO MEJOR, AL FINAL»; baja en picado al asfalto
    put("avion/subida", T["sube3"], 0.9, 0.07, 0.3)
    put("economia/panel", T["final"] - 0.08, 0.5, 0.09, 0.2)
    put("avion/whoosh_largo", T["picado"], 0.9, 0.09, 0.35)
    # 4 · el asfalto se vuelve de cristal; «ASFALTO»; «BOBINAS DE COBRE»; «1,5 KM»
    put("gafas/ultravioleta", T["debajo"] - 0.05, 0.9, 0.09, 0.35)
    put("lanzamiento/tap", T["asfalto"] - 0.08, 0.3, 0.08, 0.1)
    put("lanzamiento/palabra", T["bobinas"] - 0.05, 0.45, 0.09, 0.15)
    put("lanzamiento/cifra", T["detras4"] - 0.08, 0.45, 0.09, 0.15)
    # 5 · la caja de control; la corriente corre por el cable; se enciende UNA bobina
    put("cerradura/metal", T["caja"] - 0.03, 0.5, 0.07, 0.2)
    put("gta6/fibra", T["manda"] - 0.1, 1.1, 0.11, 0.4)
    put("quimica/encendido", T["corriente5"], 0.6, 0.10, 0.2)
    # 6 · nace el campo magnético y atraviesa el asfalto
    put("gafas/onda", T["crea"] - 0.05, 0.9, 0.10, 0.35)
    put("avion/onda", T["atraviesa"] - 0.1, 0.8, 0.08, 0.3)
    # 7 · llega el coche y frena encima; el barrido lo vuelve de cristal; el campo sube al receptor; corriente; la batería se llena
    put("gafas/barrido", T["barrido7"], 0.8, 0.09, 0.3)
    put("gafas/frenar", T["frena"], 0.7, 0.08, 0.3)
    put("gafas/onda", T["atrapa"] - 0.1, 0.9, 0.09, 0.35)
    put("quimica/encendido", T["convierte"] - 0.05, 0.6, 0.09, 0.2)
    put("cripto/llenar", T["bateria7"] - 0.4, 1.0, 0.10, 0.3)
    # 8 · el móvil sobre su cargador (rayos X); de golpe, la autopista
    put("gafas/barrido", T["cargador"] - 0.05, 0.7, 0.08, 0.3)
    put("avion/whoosh_largo", T["plena"] - 0.1, 1.0, 0.10, 0.4)
    # 9 · desde arriba: solo se enciende la de debajo; detrás, se apagan
    put("quimica/encendido", T["enciende"] - 0.03, 0.6, 0.08, 0.2)
    put("quimica/apagado", T["apaga"] - 0.05, 0.6, 0.08, 0.2)
    # 10 · el camión eléctrico pasa rozando (latigazo de cámara); el contador sube hasta 300 kW; la barra del cargador rápido
    put("robo_banco/camion", T["latigazo"] - 0.9, 1.4, 0.07, 0.5, fin=0.3)
    put("calle_ia/whoosh", T["latigazo"] - 0.12, 0.6, 0.12, 0.2)
    put("lanzamiento/contador", T["dar"] - 0.1, 1.2, 0.09, 0.3)
    put("lanzamiento/cifra", T["masde"], 0.45, 0.10, 0.15)
    put("economia/barras", T["cargadores"] - 0.1, 0.6, 0.08, 0.2)
    # 11 · «¿LO MEJOR?»; el barrido descubre la batería
    put("avion/pregunta", T["mejor11"] - 0.05, 0.6, 0.09, 0.2)
    put("gafas/barrido", T["barrido11"], 0.8, 0.09, 0.3)
    put("economia/brillo", T["bateria11"] - 0.05, 0.6, 0.08, 0.2)
    # 12 · «ESTUDIO SUECO»; salen 7 de los 10 módulos; «−70 %»; más ligero (sube); más barato
    put("lanzamiento/tap", T["segun"] - 0.03, 0.3, 0.08, 0.1)
    put("robot_neuronas/despiece", T["setenta"] - 0.1, 0.8, 0.10, 0.3)
    put("lanzamiento/cifra", T["setenta"] + 0.05, 0.45, 0.10, 0.15)
    put("avion/sube", T["ligero"] - 0.1, 0.6, 0.08, 0.2)
    put("economia/moneda_sola", T["barato"] - 0.05, 0.6, 0.09, 0.2)
    # 13 · Japón al anochecer; «HONDA · JAPÓN»; el «2027» sobre la autopista
    put("avion/whoosh_largo", T["japon"] - 0.1, 1.0, 0.09, 0.4)
    put("lanzamiento/tap", T["honda"] + 0.05, 0.3, 0.08, 0.1)
    put("lanzamiento/solido", T["dos"] - 0.6, 0.7, 0.10, 0.25)
    # 14 · «Mándaselo»; la cámara baja hasta el coche del principio (bucle)
    put("lanzamiento/enviado", T["mandaselo"] + 0.02, 0.6, 0.11, 0.2)
    put("avion/whoosh_largo", T["baja14"], 1.1, 0.08, 0.45)
    sfx.write(path, out[: int(round(END * SR))], drive=1.0, level=0.9)


def mezcla(dst):
    """Voz (−15 LUFS) + efectos → AAC (para --audio y para el vídeo)."""
    sfxp = os.path.join(ROOT, "out", "sfx.wav")
    sfx_track(sfxp)
    return sfxp


FILTRO = ("[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[v];[2:a]volume=0.8[s];"
          "[v][s]amix=inputs=2:duration=first:normalize=0,volume=1.6dB,alimiter=limit=0.89:level=false[a]")


def main(dst=os.path.join(ROOT, "out", "carretera.mp4")):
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
