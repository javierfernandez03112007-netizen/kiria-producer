"""Compone «IA en el espacio» (Nvidia Kyber Galaxy): fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) + subtítulos
palabra a palabra en Impact + la voz de Javi (ElevenLabs, 14-12, ajustada con ajustar_voz.py) + efectos, uno por suceso. Sin música ni cama.

Los instantes salen de la voz (tiempos.json): son las mismas marcas M que web/historia.js, y los sucesos de la imagen se calculan aquí
IGUAL que en web/tramo1.js, tramo4.js, tramo6.js y tramo8.js (si se toca uno de esos tiempos allí, tocarlo también en sucesos()).
Efectos: solo de la biblioteca del canal (projects/*/assets/sfx, generados con ElevenLabs; la clave sigue dando 401 para generar más).

    python3 compose_espacio.py [salida.mp4] [--test t1 t2 …] [--sfx] [--audio]
        FRAMES_DIR=out/prev FPS_IN=30 para la vista previa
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

FPS, W, H = int(os.environ.get("FPS_IN", 60)), 1080, 1920
LINES = json.load(open(os.path.join(ROOT, "tiempos.json")))
_HJS = open(os.path.join(ROOT, "web", "historia.js"), encoding="utf-8").read()
COLA = float(re.search(r"const COLA = ([\d.]+);", _HJS).group(1))
END = LINES[-1]["end"] + COLA                                     # = FIN de web/historia.js (la voz + la cola del bucle)
N = int(round(END * FPS))
FRAMES = os.environ.get("FRAMES_DIR", os.path.join(ROOT, "out", "frames"))
AUDIO = os.path.join(ROOT, "assets", "voz.mp3")
WORDS = [dict(w, n=norm(w["w"]), line=i + 1) for i, l in enumerate(LINES) for w in l["words"]]


def M(word, line, k=1, fin=False):
    """El instante en que empieza (o acaba) la palabra: las marcas M de web/historia.js."""
    c = 0
    for w in WORDS:
        if w["line"] == line and w["n"] == norm(word):
            c += 1
            if c == k:
                return w["end"] if fin else w["start"]
    raise KeyError(word)


def F(i):
    return LINES[i - 1]["start"], LINES[i - 1]["end"]


# ---------------------------------------------------------------- subtítulos (Impact; la palabra clave en amarillo)
GO, WH = "#FFD54A", "#F2F4F6"
_K = {1: {"superordenador": GO, "espacio": GO},
      2: {"72": GO, "chips": GO, "tonelada": GO},
      3: {"problema": GO, "termo": GO},
      4: {"Sol": GO, "ocho": GO, "veces": GO},
      5: {"millón": GO},
      6: {"vacío": GO, "aire": GO, "café": GO},
      7: {"radiadores": GO, "luz": GO, "invisible": GO},
      8: {"preguntas": GO, "arriba": GO},
      9: {"Mándaselo": GO, "ChatGPT": GO}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None
SUB_Y0 = int(os.environ.get("SUB_Y0", 1430))     # en el tercio de abajo: los rótulos de la escena van arriba y la pieza en el centro


def lineas_sub():
    """Las frases para los subtítulos: «Setenta y dos» se lee «72» (como el contador de la escena) y «2027…» no sale abajo (la escena lo
    escribe con cifras 3D junto a la caja mientras se oye: no se lee dos veces a la vez, como «1854» en el ascensor)."""
    out = []
    for i, l in enumerate(LINES, 1):
        ws = [dict(w) for w in l["words"]]
        if i == 2:
            a = next(k for k, w in enumerate(ws) if norm(w["w"]) == "setenta")
            ws[a:a + 3] = [dict(w="72", start=ws[a]["start"], end=ws[a + 2]["end"])]
        if i == 8:
            ws = [w for w in ws if norm(w["w"]) != "2027"]
        out.append(dict(l, words=ws))
    return out


def compose(fi):
    t = fi / FPS
    img = cv2.imread(os.path.join(FRAMES, f"f{fi:05d}.jpg"))
    if img is None and os.environ.get("TEST_FONDO"): img = np.full((H, W, 3), 40, np.uint8)     # (solo --test sin fotogramas)
    if img.shape[1] != W: img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    img = img.astype(np.float32) / 255
    SUBS.draw(img, t, 1 - prog(t, END - 0.45, 0.3))              # el último subtítulo se va antes del último fotograma (bucle)
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()


def init():
    global SUBS
    SUBS = Subs(lineas_sub(), KEY, {}, y=SUB_Y0, size=96, style="accent", accent=hex_bgr(WH), stroke=8, face="impact")


# ---------------------------------------------------------------- sucesos de la imagen (los mismos tiempos que en los tramos)
def sucesos():
    s = {}
    # tramo1.js (frases 1–3)
    s["enciende"] = 0.1                                           # los 72 chips se encienden en ola (hasta «superordenador» + 0,6)
    s["sol"] = M("espacio", 1) - 0.3                              # el Sol asoma por el borde de la Tierra detrás del armario
    s["cuenta"] = M("setenta", 2) + 0.05                          # contador 0 → 72 (hasta «chips» + 0,75)
    s["cuentaFin"] = M("chips", 2) + 0.75
    s["pliega"] = M("caja", 2) - 0.05                             # el armario se pliega en la caja (1,3 s)
    s["kilos"] = M("media", 2) - 0.05                             # «KYBER GALAXY · ≈ 500 KG»
    s["termo_entra"] = M("problema", 3) - 0.35                    # entra el termo dando vueltas
    s["tapon"] = M("termo", 3) - 0.15                             # el tapón se desenrosca y se va
    s["zambullida"] = M("termo", 3) + 0.25 - 0.6                  # la cámara se mete por la boca (hasta F4 − 0,25: negro)
    # tramo4.js (frases 4–5)
    s["arriba"] = M("arriba", 4) - 0.1                            # sube de golpe a 30.000 km (1 s)
    s["orbita"] = M("sol", 4) - 0.1                               # la órbita se dibuja con luz
    s["empujon"] = M("panel", 4) - 0.3                            # empujón hacia el satélite (hasta «panel» + 0,35)
    s["alas"] = M("panel", 4) + 0.05                              # despliega las alas (1,2 s)
    s["barras"] = M("ocho", 4) - 0.1                              # el cartel de las barras
    s["millon"] = M("millón", 5) - 0.12                           # se aleja de golpe (1,45 s) y se encienden los anillos
    s["contador"] = M("millón", 5) + 0.05                         # contador hasta 1.000.000 (1,05 s)
    s["permiso"] = M("millón", 5) + 0.5                           # «PERMISO PARA HASTA 1.000.000»
    # tramo6.js (frases 6–7)
    s["picado"] = min(F(6)[0] - 0.1, M("vacío", 6) - 0.9)         # del millón a la caja (0,85 s)
    s["vacio"] = M("vacío", 6) - 0.1                              # la caja se vuelve de cristal: barrido a cámara térmica
    s["calor"] = M("calor", 6) - 0.1                              # el calor se amontona (hasta «chips» + 0,1)
    s["cafe"] = M("café", 6) - 0.12                               # destello: la caja pasa a ser el termo
    s["vuelve"] = F(7)[0] - 0.15                                  # destello: el termo vuelve a ser la caja
    s["radiadores"] = M("despliega", 7) - 0.05                    # se despliegan los radiadores (hasta «alas» + 0,3)
    s["liquido"] = M("radiadores", 7)                             # el líquido caliente los recorre
    s["ondas"] = M("sueltan", 7) - 0.1                            # ondas rojas
    s["normal"] = M("luz", 7) - 0.1                               # el barrido devuelve la vista normal
    s["corte"] = F(8)[0] - 0.1 - 0.3                              # barrido hacia el negro del espacio (y tramo8.js entra con el contrario)
    # tramo8.js (frases 8–9)
    s["cofia"] = M("sube", 8) - 0.1                               # la cofia se abre en dos y sale la caja
    s["anio"] = M("2027", 8)                                      # «2027» en cifras 3D
    s["cae"] = M("preguntas", 8) - 1.0                            # la cámara cae 500 km hasta Madrid
    s["pregunta"] = M("preguntas", 8) + 0.3                       # sale la pregunta por el hilo
    s["llega"] = M("ia", 8) + 0.5                                 # llega al satélite: destello
    s["respuesta"] = s["llega"] + 0.2                             # la respuesta baja en oro (hasta «arriba» + 0,55)
    tB1 = M("arriba", 8) + 0.55
    s["vuelta"] = max(tB1 + 0.05, F(9)[0] - 0.3)                  # vuelta al satélite por el hilo (1,5 s)
    s["despliega"] = s["vuelta"] + 1.5 - 0.1                      # la caja se despliega en el armario (1,3 s)
    s["apaga"] = END - 0.45                                       # se apagan los chips de golpe (0,3 s) → fotograma 0
    return s


# ---------------------------------------------------------------- efectos (de la biblioteca)
SR = 48000
_CACHE = {}


def sample(name, sr=SR):                          # mono, sin el silencio del principio, pico a 0,5
    if name not in _CACHE:
        proj, nm = name.split("/")
        src = os.path.join(ROOT, "..", proj, "assets", "sfx", nm + ".mp3")
        raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", src, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).astype(np.float64); x = x / (np.abs(x).max() + 1e-9) * 0.5
        on = np.flatnonzero(np.abs(x) > 0.02); _CACHE[name] = x[max(0, on[0] - int(0.004 * sr)):] if len(on) else x
    return _CACHE[name]


def sfx_track(path):
    from engine import sfx
    out = np.zeros(int((END + 2) * SR))
    S = sucesos()

    def put(name, t0, dur, g=1.0, fade_=0.08, start=0.0, rate=1.0):
        x = sample(name)[int(start * SR):]
        if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)   # (>1: más agudo y más corto; <1: más grave)
        x = x[:max(1, int(dur * SR))].copy()
        fi = min(len(x), int(0.004 * SR)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade_ * SR)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        sfx.mix(out, x, max(0.0, t0), g)

    # 1 «Nvidia ha hecho un superordenador de IA… para el espacio.»
    put("quimica/encendido", S["enciende"], 1.2, 0.16, 0.4)                 # los 72 chips se encienden en ola
    put("medicina/dorado", S["sol"], 1.0, 0.18, 0.4)                        # el Sol asoma detrás del armario (destello dorado)
    # 2 «Setenta y dos chips de IA, en una caja de media tonelada.»
    put("gta6/contador", S["cuenta"], S["cuentaFin"] - S["cuenta"] + 0.1, 0.13, 0.25)   # 0 → 72, un destello por chip
    put("robot_neuronas/monta", S["pliega"] + 0.02, 1.0, 0.18, 0.3)         # el armario se pliega en la caja
    put("lanzamiento/cifra", S["kilos"], 0.45, 0.16, 0.15)                  # «KYBER GALAXY · ≈ 500 KG»
    # 3 «Y su gran problema lo entiendes con tu termo.»
    put("economia/whoosh_largo", S["termo_entra"], 1.0, 0.08, 0.35)         # entra el termo dando vueltas
    put("economia/giro", S["tapon"] + 0.05, 0.5, 0.16, 0.15)                # el tapón se desenrosca y sale girando
    put("cerradura/zambullida", S["zambullida"] + 0.2, 0.8, 0.16, 0.25)     # la cámara se mete por la boca negra
    # 4 «¿Por qué arriba? Allí el Sol casi nunca se pone: un panel da hasta ocho veces más.»
    put("robot_neuronas/sube", S["arriba"] - 0.02, 1.0, 0.18, 0.35)         # sube de golpe a 30.000 km
    put("robot_neuronas/dibujo", S["orbita"], 1.2, 0.13, 0.4)               # la órbita se dibuja con luz
    put("cerradura/whoosh", S["empujon"], 0.55, 0.12, 0.2)                  # empujón hasta el satélite
    put("robot_neuronas/servo", S["alas"] + 0.05, 0.6, 0.2, 0.2)            # despliega las alas solares
    put("economia/barras", S["barras"], 0.6, 0.22, 0.2)                     # las dos barras (×1, ×8)
    # 5 «Y SpaceX ya puede subir hasta un millón de satélites así.»
    put("economia/whoosh_largo", S["millon"], 1.2, 0.12, 0.4)               # se aleja de golpe hasta la Tierra entera
    put("promo_web/cuenta", S["contador"], 1.1, 0.13, 0.25)                 # contador hasta 1.000.000 y los anillos encendiéndose
    put("lanzamiento/cifra", S["permiso"], 0.45, 0.15, 0.15)                # «PERMISO PARA HASTA 1.000.000»
    # 6 «Pero en el vacío no hay aire que se lleve el calor: los chips son el café de tu termo.»
    put("robot_neuronas/picado", S["picado"] - 0.03, 0.9, 0.16, 0.25)       # de la Tierra entera a UNO de los puntos
    put("gafas/barrido", S["vacio"], 0.7, 0.2, 0.25)                        # la caja de cristal: barrido a cámara térmica
    put("tapas/medidor", S["calor"], 1.0, 0.13, 0.35)                       # el calor se amontona
    put("gafas/cambio", S["cafe"] - 0.04, 0.5, 0.2, 0.15)                   # destello: la caja es el termo
    # 7 «Por eso despliega radiadores, como alas, que sueltan el calor en forma de luz invisible.»
    put("gafas/cambio", S["vuelve"] - 0.04, 0.5, 0.16, 0.15, rate=0.9)      # destello: el termo vuelve a ser la caja
    put("robot_neuronas/despiece", S["radiadores"], 1.0, 0.16, 0.3)         # se despliegan los radiadores
    put("quimica/tuberias", S["liquido"], 1.2, 0.1, 0.4)                    # el líquido caliente los recorre
    put("gafas/onda", S["ondas"], 0.9, 0.2, 0.3)                            # ondas rojas
    put("gafas/barrido", S["normal"], 0.7, 0.15, 0.25, rate=0.9)            # el barrido devuelve la vista normal
    put("cerradura/whoosh", S["corte"], 0.5, 0.12, 0.2)                     # barrido al negro del espacio (corte escondido)
    # 8 «El primero sube en 2027… y tus preguntas a la IA podrían contestarse allí arriba.»
    put("lanzamiento/sale", S["cofia"], 0.5, 0.2, 0.15)                     # la cofia se abre y sale la caja
    put("lanzamiento/cifra", S["anio"] - 0.02, 0.45, 0.2, 0.15)             # «2027»
    put("gta6/whoosh_ciudad", S["cae"] + 0.05, 1.0, 0.16, 0.35)             # la cámara cae hasta Madrid
    put("lanzamiento/enviado", S["pregunta"] - 0.02, 0.6, 0.22, 0.25)       # sale TU PREGUNTA por el hilo
    put("robot_neuronas/llegada", S["llega"] - 0.02, 0.8, 0.16, 0.3)        # llega al satélite: destello
    put("gafas/rayo", S["respuesta"], 0.9, 0.16, 0.3)                       # la respuesta baja en oro
    # 9 «Mándaselo a quien se lo pregunta todo a ChatGPT.» → vuelta al armario del principio (bucle)
    put("cerradura/whoosh_largo", S["vuelta"], 1.4, 0.11, 0.4)              # vuelta al satélite por el hilo
    put("gafas/desmontar", S["despliega"], 1.0, 0.14, 0.3)                  # la caja se despliega en el armario
    put("quimica/apagado", S["apaga"] - 0.05, min(0.9, END - S["apaga"]), 0.12, 0.3)   # se apagan los chips → fotograma 0
    sfx.write(path, out[: int(round(END * SR))], drive=1.0, level=0.9)


AFILTRO = ("[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[v];[2:a]volume=0.8[s];"
           "[v][s]amix=inputs=2:duration=first:normalize=0,volume=1.7dB,alimiter=limit=0.89:level=false[a]")


def main(dst=os.path.join(ROOT, "out", "nvidia_espacio.mp4")):
    missing = [i for i in range(N) if not os.path.exists(os.path.join(FRAMES, f"f{i:05d}.jpg"))]
    if missing:
        sys.exit(f"faltan {len(missing)} fotogramas (p. ej. {missing[:5]})")
    os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
    sfxp = os.path.join(ROOT, "out", "sfx.wav")
    sfx_track(sfxp)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-i", AUDIO, "-i", sfxp, "-filter_complex", AFILTRO,
           "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", os.environ.get("PRESET", "medium"), "-crf", "20", "-maxrate", "7M", "-bufsize", "14M", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest", "-movflags", "+faststart", dst]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(int(os.environ.get("PROCS", 4)), initializer=init) as pool:
        for buf in pool.imap(compose, range(N), chunksize=8):
            ff.stdin.write(buf)
    ff.stdin.close()
    ff.wait()
    print("vídeo →", dst)


def solo_audio(dst=os.path.join(ROOT, "out", "audio_prueba.wav")):
    """Voz + efectos sin imagen, con la misma cadena que el vídeo (para escuchar y medir antes de tener fotogramas)."""
    sfxp = os.path.join(ROOT, "out", "sfx.wav"); sfx_track(sfxp)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-t", f"{END:.3f}", "-i", "anullsrc=r=48000:cl=stereo", "-i", AUDIO, "-i", sfxp,
                    "-filter_complex", AFILTRO.replace("duration=first", "duration=longest") + ";[a]atrim=0:" + f"{END:.3f}" + "[b]",
                    "-map", "[b]", dst], check=True)
    print("audio →", dst)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--test":
        init()
        os.makedirs(os.path.join(ROOT, "out", "ctest"), exist_ok=True)
        for t in [float(x) for x in sys.argv[2:]]:
            fr = np.frombuffer(compose(int(round(t * FPS))), np.uint8).reshape(H, W, 3)
            cv2.imwrite(os.path.join(ROOT, "out", "ctest", f"c{t:05.2f}.jpg"), fr)
    elif len(sys.argv) > 1 and sys.argv[1] == "--sfx":
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        sfx_track(os.path.join(ROOT, "out", "sfx.wav")); print({k: round(v, 2) for k, v in sucesos().items()})
    elif len(sys.argv) > 1 and sys.argv[1] == "--audio":
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        solo_audio()
    elif len(sys.argv) > 1:
        main(os.path.join(ROOT, sys.argv[1]))
    else:
        main()
