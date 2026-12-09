"""Compone «El Bugatti Tourbillon por dentro»: fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) + subtítulos palabra a
palabra en Impact + la voz de Javi (ElevenLabs, 9-12, ajustada con ajustar_voz.py) + efectos, uno por suceso. Sin música.
Los instantes salen de la voz (tiempos.json): son las mismas marcas que web/historia.js; los del coche (frena, sale, vuelve, arranca) son
las mismas constantes que web/main.js.

Efectos: de la biblioteca del canal (projects/*/assets/sfx) y, lo que no está en ella (el V16, las ruedas, los turbos, los eléctricos, la
explosión del cilindro), SINTETIZADO en sonido.py: la clave de ElevenLabs sigue sin llegar (9-12: 401), así que no se pueden generar.

    python3 compose_tourbillon.py [--test t1 t2 …] [--sfx]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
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
sys.path.insert(0, ROOT)
from engine.fin_draw import prog, hex_bgr  # noqa: E402
from engine.subs import Subs, norm  # noqa: E402
import sonido as so  # noqa: E402

FPS, W, H = int(os.environ.get("FPS_IN", 60)), 1080, 1920
LINES = json.load(open(os.path.join(ROOT, "tiempos.json")))
_HJS = open(os.path.join(ROOT, "web", "historia.js"), encoding="utf-8").read()
END = float(re.search(r"export const FIN = ([\d.]+);", _HJS).group(1))          # = FIN de web/historia.js (lo escribe marcas.py)
RUGIDO = [float(x) for x in re.search(r"export const RUGIDO = \[([\d.]+), ([\d.]+)\]", _HJS).groups()]
N = int(round(END * FPS))
FRAMES = os.environ.get("FRAMES_DIR", os.path.join(ROOT, "out", "frames"))
AUDIO = os.path.join(ROOT, "assets", "voz.mp3")
WORDS = [dict(w, n=norm(w["w"]), line=i + 1) for i, l in enumerate(LINES) for w in l["words"]]

# el coche en el estudio (las mismas constantes que web/main.js)
V0 = 100 / 3.6
T_FRENA = (7.6, 12.4); T_SALE = (14.30, 17.5); T_VUELVE = (45.9, 47.6); T_BAJA = (47.6, 48.7)
T_ARRANCA = RUGIDO[0] + 0.08; A_ARR = V0 / 2.0


def vel(t):
    """Velocidad del coche (m/s) en el segundo t (la derivada de cocheEn de main.js)."""
    if t < T_FRENA[0]: return V0
    if t < T_FRENA[1]: u = (t - T_FRENA[0]) / (T_FRENA[1] - T_FRENA[0]); return V0 * (1 - (3 * u * u - 2 * u ** 3))
    if t < T_SALE[0]: return 0.0
    if t < T_VUELVE[0]: return 5.5 * (t - T_SALE[0])
    if t < T_VUELVE[1]: u = (t - T_VUELVE[0]) / (T_VUELVE[1] - T_VUELVE[0]); return -9.5 * 6 * u * (1 - u) / (T_VUELVE[1] - T_VUELVE[0])
    if t < T_ARRANCA: return 0.0
    s = t - T_ARRANCA
    return A_ARR * s if s < 2.0 else V0


def at(word, line, k=1):
    c = 0
    for w in WORDS:
        if w["line"] == line and w["n"] == norm(word):
            c += 1
            if c == k:
                return w["start"] - 0.03
    raise KeyError(word)


# ---------------------------------------------------------------- subtítulos (Impact; la palabra clave en amarillo)
GO, WH = "#FFD54A", "#F2F4F6"
_K = {1: {"Bugatti": GO, "dieciséis": GO, "tres": GO, "eléctricos": GO},
      2: {"relojeros": GO, "suizos": GO, "seiscientas": GO, "zafiros": GO, "rubíes": GO},
      3: {"motor": GO, "sacarlo": GO},
      4: {"chispa": GO, "explotar": GO, "pistón": GO, "cigüeñal": GO},
      5: {"nueve": GO, "mil": GO, "doscientas": GO},
      6: {"cuatro": GO, "turbos": GO, "presión": GO},
      7: {"tarda": GO, "rápido": GO},
      8: {"uno": GO, "ciento": GO, "cincuenta": GO, "empujón": GO},
      9: {"eléctricos": GO, "parado": GO},
      10: {"Mil": GO, "ochocientos": GO, "caballos": GO},
      11: {"Mándaselo": GO, "muerta": GO}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None
SUB_Y0 = int(os.environ.get("SUB_Y0", 1430))     # en el tercio de abajo: los rótulos de la escena van arriba y la pieza en el centro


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
    SUBS = Subs(LINES, KEY, {}, y=SUB_Y0, size=96, style="accent", accent=hex_bgr(WH), stroke=8, face="impact")


# ---------------------------------------------------------------- efectos
SR = so.SR
_CACHE = {}


def sample(name, sr=SR):                          # mono, sin el silencio del principio, pico a 0,5
    if name not in _CACHE:
        proj, nm = name.split("/")
        src = os.path.join(ROOT, "..", proj, "assets", "sfx", nm + ".mp3")
        raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", src, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).astype(np.float64); x = x / (np.abs(x).max() + 1e-9) * 0.5
        on = np.flatnonzero(np.abs(x) > 0.02); _CACHE[name] = x[max(0, on[0] - int(0.004 * sr)):] if len(on) else x
    return _CACHE[name]


def times():
    k = lambda w, li, n=1: at(w, li, n)
    return dict(dieciseis=k("dieciséis", 1), tres=k("tres", 1), motores=k("motores", 1), electricos=k("eléctricos", 1),
                relojes=k("relojes", 2), seiscientas=k("seiscientas", 2), zafiros=k("zafiros", 2), rubies=k("rubíes", 2),
                detras=k("Detrás", 3), vamos=k("Vamos", 3), sacarlo=k("sacarlo", 3),
                cilindro=k("cilindro", 4), chispa=k("chispa", 4), explotar=k("explotar", 4), empuja=k("empuja", 4), girar=k("girar", 4),
                nueve=k("nueve", 5), vueltas=k("vueltas", 5), mil5=k("mil", 5, 2), explosiones=k("explosiones", 5),
                cuatro=k("cuatro", 6), meten=k("meten", 6), masaire=k("más", 6, 1), masexplosion=k("más", 6, 2),
                pero7=k("Pero", 7), necesita7=k("necesita", 7), rapido=k("rápido", 7),
                este=k("Este", 8), ciento=k("ciento", 8), pero8=k("pero", 8), empujon=k("empujón", 8),
                eso=k("eso", 9), electricos9=k("eléctricos", 9), desde=k("desde", 9),
                mil10=k("Mil", 10, 1), ochocientos10=k("ochocientos", 10, 1), mil10b=k("mil", 10, 2),
                mandaselo=k("Mándaselo", 11))


def sm(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def motor_y_ruedas(T_, dur):
    """La «cama» del coche: el V16 (vueltas y acelerador según la historia), las ruedas y el aire. Se calcula sobre [0, FIN + 0,6] con la
    historia «enrollada» (lo que pasa tras FIN es lo del principio) para que el final enlace con el principio sin costura."""
    n = int(dur * SR); t = np.arange(n) / SR
    kmh = np.array([abs(vel(x if x < END else x - END)) * 3.6 for x in t[::480]]); kmh = np.interp(t, t[::480], kmh)
    crucero = 1200 + kmh * 42                       # la aguja de vueltas del cuadro (main.js): 5.400 a 100 km/h, 1.200 parado
    # vueltas (rpm) y acelerador (carga) por tramos
    R = [(0.0, 5400, 0.55), (T_["dieciseis"] - 0.05, 5400, 0.55), (T_["dieciseis"] + 0.25, 7200, 1.0), (T_["dieciseis"] + 0.85, 5400, 0.55),
         (T_FRENA[0], 5400, 0.5), (T_FRENA[0] + 0.25, None, 0.05), (T_FRENA[1], 1200, 0.08), (T_["vamos"] - 0.05, 1150, 0.2),
         (T_["vamos"] + 0.5, 0, 0.0),                                                      # «Vamos a sacarlo»: se apaga y sale
         (T_["nueve"] - 0.3, 0, 0.0), (T_["nueve"] - 0.05, 900, 0.6), (T_["vueltas"] + 0.3, 9000, 1.0), (T_["explosiones"] + 1.3, 9000, 1.0),
         (T_["explosiones"] + 1.9, 3500, 0.35), (T_["masaire"] - 0.1, 3500, 0.4), (T_["masexplosion"] + 0.05, 6500, 1.0),
         (T_["pero7"] - 0.1, 2400, 0.4), (T_["pero7"] + 0.3, 2000, 0.6), (T_["rapido"] + 0.3, 7000, 1.0), (T_["este"] - 0.1, 3200, 0.4),
         (T_["pero8"], 3000, 0.4), (T_["empujon"] + 0.5, 3300, 0.9), (T_["eso"] + 0.2, 2400, 0.3),
         (T_["eso"] + 0.8, 0, 0.0),                                                        # «Por eso lleva los eléctricos»: el V16 se calla
         (T_BAJA[1] + 0.2, 0, 0.0), (T_BAJA[1] + 0.45, 260, 0.3), (T_BAJA[1] + 0.9, 300, 0.3), (T_BAJA[1] + 1.15, 1900, 0.7),   # arranca
         (T_BAJA[1] + 1.6, 1150, 0.2), (RUGIDO[0] - 0.02, 1150, 0.2), (RUGIDO[0] + 0.1, 4200, 1.0),
         (T_ARRANCA + 1.0, 8600, 1.0), (T_ARRANCA + 1.05, 6300, 0.9), (T_ARRANCA + 2.0, 8300, 1.0), (T_ARRANCA + 2.15, 5400, 0.6),
         (END, 5400, 0.55), (END + 0.6, 5400, 0.55)]
    ts = [r[0] for r in R]
    rpm = np.interp(t, ts, [r[1] if r[1] is not None else 5400 for r in R])
    # en la frenada las vueltas siguen a la aguja (la velocidad)
    fr = (t > T_FRENA[0] + 0.25) & (t < T_FRENA[1]); rpm[fr] = crucero[fr]
    carga = np.interp(t, ts, [r[2] for r in R])
    rpm = so.lp(rpm, 6, 1); carga = np.clip(so.lp(carga, 8, 1), 0, 1)                 # sin escalones
    on = np.clip(rpm / 250, 0, 1)                                                        # apagado = silencio
    y = so.v16(np.maximum(rpm, 120), carga) * on
    # dentro de la cabina (del picado a cuando la cámara sale por el techo con el motor) se oye apagado
    din = sm(t, 5.0, 5.7) * (1 - sm(t, 13.8, 14.4))
    y = (1 - din) * y + din * so.lp(y, 650, 2) * 1.6
    # el motor fuera del coche (flotando en el estudio) no tiene escape: algo más seco y mecánico
    fuera = sm(t, 14.4, 15.0) * (1 - sm(t, T_BAJA[1] - 0.2, T_BAJA[1]))
    y = (1 - fuera) * y + fuera * so.hp(y, 160, 1)
    # petardeos al soltar el gas en la frenada
    pet = np.zeros(n); p = so.petardeos(T_FRENA[1] - T_FRENA[0] - 1.0, 6.0); s = int((T_FRENA[0] + 0.3) * SR); pet[s:s + len(p)] = p
    pet = so.lp(pet, 1100) * 0.5
    # ruedas y aire (solo con el coche cerca de la cámara: hasta que sale del estudio y desde que vuelve), apagados en la cabina
    v = np.array([vel(x if x < END else x - END) for x in t[::480]]); v = np.interp(t, t[::480], v)
    cerca = 1 - sm(t, T_SALE[0] + 1.0, T_SALE[0] + 2.2) * (1 - sm(t, T_VUELVE[0] - 0.3, T_VUELVE[0]))
    ru = so.rodadura(v) * cerca; ru = (1 - din) * ru + din * so.lp(ru, 500) * 1.4
    # los eléctricos de delante mueven el coche cuando el motor está fuera (se va, y vuelve marcha atrás)
    el = so.electrico(np.clip(np.abs(v) / 14, 0, 1)) * (sm(t, T_SALE[0] - 0.1, T_SALE[0] + 0.2) * (1 - sm(t, T_SALE[0] + 1.6, T_SALE[0] + 2.4))
                                                         + sm(t, T_VUELVE[0] - 0.1, T_VUELVE[0] + 0.2) * (1 - sm(t, T_VUELVE[1] - 0.2, T_VUELVE[1] + 0.2)))
    return so.norma(y, 1.0) * 0.55 + pet * 0.35 + so.norma(ru, 1.0) * 0.16 + el * 0.10


def sfx_track(path):
    from engine import sfx
    out = np.zeros(int((END + 1) * SR))
    T_ = times()

    def mezcla(x, t0, g=1.0):
        sfx.mix(out, x, max(0.0, t0), g)

    def put(name, t0, dur, g=1.0, fade_=0.08, start=0.0, rate=1.0):
        x = sample(name)[int(start * SR):]
        if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
        x = x[:max(1, int(dur * SR))].copy()
        fi = min(len(x), int(0.004 * SR)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade_ * SR)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        mezcla(x, t0, g)

    # la cama del coche: el final enlaza con el principio (lo que suena tras FIN se funde en los primeros 0,6 s)
    cama = motor_y_ruedas(T_, END + 0.6); nE = int(END * SR); L = len(cama) - nE
    cola = cama[nE:].copy(); w = np.linspace(0, 1, L)
    ini = cama[:L] * w + cola * (1 - w)
    cama = cama[:nE].copy(); cama[:L] = ini
    # nivel: bajo la voz, la cama va baja; en el rugido (sin voz) sube
    t = np.arange(nE) / SR
    gan = 0.20 + 0.05 * sm(t, T_["nueve"], T_["vueltas"] + 0.3) * (1 - sm(t, T_["explosiones"] + 1.2, T_["explosiones"] + 1.9)) \
        + 1.0 * sm(t, RUGIDO[0] - 0.05, RUGIDO[0] + 0.15) * (1 - sm(t, RUGIDO[1] - 0.2, RUGIDO[1] + 0.3))
    mezcla(cama * gan, 0.0)

    # 1 · los tres motores eléctricos se encienden: un toque por cada número; el picado entra en la cabina
    for k, nm in enumerate(["tres", "motores", "electricos"]):
        put("cerradura/blip", T_[nm] + 0.02, 0.3, 0.12 + 0.03 * k, 0.1)
    put("cerradura/zambullida", 4.80, 0.9, 0.14, 0.3)
    # 2 · el cuadro de relojería: tictac, despiece de 600 piezas (con su contador), zafiro y rubí
    put("lanzamiento/tictac", T_["relojes"] + 0.05, T_["seiscientas"] - T_["relojes"] - 0.1, 0.10, 0.3)
    put("robot_neuronas/despiece", T_["seiscientas"] - 0.04, 1.4, 0.20, 0.4)
    put("lanzamiento/contador", T_["seiscientas"] + 0.02, 0.9, 0.08, 0.3)
    put("gafas/brillo", T_["zafiros"] + 0.02, 0.8, 0.16, 0.3)
    put("economia/brillo", T_["rubies"] + 0.02, 0.8, 0.16, 0.3)
    # 3 · la cámara se da la vuelta; «Vamos a sacarlo»: se suelta y sube
    put("gafas/barrido", T_["detras"] + 0.05, 0.8, 0.10, 0.3)
    put("cerradura/bloqueo", T_["vamos"] + 0.02, 0.6, 0.22, 0.2)
    put("avion/servo", T_["sacarlo"] - 0.05, 1.2, 0.14, 0.4)
    # 4 · el cilindro en corte: chispa, explosión (a cámara lenta), el pistón baja, el cigüeñal gira
    put("cerradura/lamina", T_["cilindro"] - 0.02, 0.6, 0.14, 0.2)
    put("magisterio/chispa", T_["chispa"] + 0.04, 0.6, 0.22, 0.2)
    mezcla(so.explosion(1.6, 2.2) * 0.5, T_["explotar"] + 0.02, 0.55)
    put("cerradura/clunk", T_["empuja"] + 0.04, 0.6, 0.22, 0.2)
    put("avion/giro", T_["girar"] + 0.02, 1.0, 0.14, 0.3)
    # 5 · el contador de explosiones
    put("lanzamiento/contador", T_["mil5"] + 0.02, 1.0, 0.08, 0.3)
    # 6 · los cuatro turbos del antecesor: aparecen; meten aire a presión
    put("gafas/aire", T_["cuatro"] - 0.05, 0.9, 0.14, 0.3)
    n6 = int(2.6 * SR); g6 = np.clip(np.arange(n6) / SR / 1.0, 0, 1)
    tu = so.turbo(g6, np.clip(np.arange(n6) / SR / 0.6, 0, 1) * (1 - sm(np.arange(n6) / SR, 1.8, 2.6)))
    mezcla(so.norma(tu * (1 - sm(np.arange(n6) / SR, 2.0, 2.6))), T_["meten"] - 0.05, 0.16)
    # 7 · el turbo tarda en soplar: no silba hasta que el motor ya va rápido
    a7, b7 = T_["pero7"], T_["rapido"] + 0.6; n7 = int((b7 - a7) * SR); t7 = np.arange(n7) / SR + a7
    giro7 = sm(t7, T_["necesita7"] + 0.3, T_["rapido"] + 0.3)
    mezcla(so.norma(so.turbo(giro7, giro7 * 0.6) * (1 - sm(t7, b7 - 0.3, b7))), a7, 0.18)
    # 8 · sin turbos: se van; −150 kg; le falta el empujón
    put("lanzamiento/absorbe", T_["este"] + 0.02, 0.8, 0.16, 0.3)
    put("lanzamiento/cifra", T_["ciento"] + 0.02, 0.5, 0.14, 0.15)
    put("economia/caida", T_["empujon"] - 0.05, 0.8, 0.14, 0.3)
    # 9 · llegan los eléctricos y la batería (y encajan); «desde parado»: empujan de golpe
    put("avion/llegada", T_["eso"] - 0.1, 1.0, 0.16, 0.3)
    put("cerradura/alineado", T_["electricos9"] + 0.45, 0.6, 0.16, 0.2)
    n9 = int(1.2 * SR); t9 = np.arange(n9) / SR
    mezcla(so.norma(so.electrico(sm(t9, 0.0, 0.25) * (1 - 0.3 * sm(t9, 0.6, 1.2))) * (1 - sm(t9, 0.8, 1.2))), T_["desde"] - 0.02, 0.20)
    # 10 · el conjunto baja y entra en el coche; los contadores de caballos
    put("avion/servo", T_BAJA[0] - 0.05, T_BAJA[1] - T_BAJA[0] + 0.1, 0.12, 0.3)
    put("cerradura/clunk", T_BAJA[1] - 0.03, 0.6, 0.24, 0.2)
    put("lanzamiento/contador", T_["mil10"] + 0.02, 0.6, 0.08, 0.2)
    put("lanzamiento/cifra", T_["ochocientos10"] + 0.02, 0.5, 0.10, 0.15)
    put("lanzamiento/marcador", T_["mil10b"] + 0.02, 0.8, 0.12, 0.3)
    # 11 · el rugido y la arrancada: las ruedas de atrás patinan un instante
    mezcla(so.chirrido_ruedas(0.5), T_ARRANCA + 0.02, 0.10)
    sfx.write(path, out[: int(round(END * SR))], drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "tourbillon.mp4")):
    missing = [i for i in range(N) if not os.path.exists(os.path.join(FRAMES, f"f{i:05d}.jpg"))]
    if missing:
        sys.exit(f"faltan {len(missing)} fotogramas (p. ej. {missing[:5]})")
    os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
    sfxp = os.path.join(ROOT, "out", "sfx.wav")
    sfx_track(sfxp)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-i", AUDIO, "-i", sfxp, "-filter_complex",
           "[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[v];[2:a]volume=0.8[s];[v][s]amix=inputs=2:duration=first:normalize=0,volume=0.9dB,alimiter=limit=0.89:level=false[a]",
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
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        sfx_track(os.path.join(ROOT, "out", "sfx.wav")); print({k: round(v, 2) for k, v in times().items()})
    elif len(sys.argv) > 1:
        main(os.path.join(ROOT, sys.argv[1]))
    else:
        main()
