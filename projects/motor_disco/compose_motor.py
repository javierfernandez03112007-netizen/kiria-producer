"""Compone «El motor de 13 kilos» (Mercedes-YASA, flujo axial): fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) +
subtítulos palabra a palabra en Impact + la voz de Javi (ElevenLabs, 10-12, ajustada con ajustar_voz.py) + efectos, uno por suceso. Sin música.
Los instantes salen de la voz (tiempos.json): son las mismas marcas que web/historia.js. Las piezas que dura la imagen y no la voz (la lluvia
de 20 discos, la luz que corre por las bobinas, la arrancada del coche) están en las constantes de abajo: hay que dejarlas IGUAL que en
web/historia.js cuando esté hecho.

Efectos: de la biblioteca del canal (projects/*/assets/sfx) y, lo que no está en ella (el zumbido del motor eléctrico que sube y baja con las
vueltas, las bobinas que se encienden una tras otra, la puerta que no para de girar), SINTETIZADO aquí y en sonido.py (el del Tourbillon): la
clave de ElevenLabs sigue sin llegar (401), así que no se pueden generar.

    python3 compose_motor.py [--test t1 t2 …] [--sfx]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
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
_HP = os.path.join(ROOT, "web", "historia.js")
_HJS = open(_HP, encoding="utf-8").read() if os.path.exists(_HP) else ""
_FIN = re.search(r"export const FIN = ([\d.]+);", _HJS)
END = float(_FIN.group(1)) if _FIN else 41.9      # = FIN de web/historia.js; mientras no esté, 41,9 s (la voz acaba en 41,02)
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
                return w["start"] - 0.03
    raise KeyError(word)


# ---------------------------------------------------------------- subtítulos (Impact; la palabra clave en amarillo)
GO, WH = "#FFD54A", "#F2F4F6"
_K = {1: {"trece": GO, "kilos": GO, "mil": GO, "caballos": GO},
      2: {"V16": GO, "Bugatti": GO, "veinte": GO},
      3: {"truco": GO, "tú": GO, "puerta": GO},
      4: {"bobinas": GO, "cobre": GO, "persiguen": GO},
      5: {"normal": GO, "eje": GO, "bisagras": GO},
      6: {"pomo": GO, "borde": GO, "plato": GO},
      7: {"coche": GO, "AMG": GO, "tres": GO},
      8: {"Mándaselo": GO, "grande": GO, "potente": GO}}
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
    return dict(motor=k("motor", 1), trece=k("trece", 1), mil=k("mil", 1), caballos=k("caballos", 1),
                los2=k("Los", 2), v16=k("V16", 2), bugatti=k("Bugatti", 2), veinte=k("veinte", 2),
                truco=k("truco", 3), usas=k("usas", 3), abrir=k("abrir", 3), puerta3=k("puerta", 3),
                dentro=k("Dentro", 4), bobinas=k("bobinas", 4), encienden=k("encienden", 4), imanes4=k("imanes", 4), persiguen=k("persiguen", 4),
                un5=k("Un", 5), normal=k("normal", 5), tiene=k("tiene", 5), eje=k("eje", 5), empujar=k("empujar", 5), puerta5=k("puerta", 5),
                bisagras=k("bisagras", 5),
                este=k("Este", 6), empuja=k("empuja", 6), pomo=k("pomo", 6), imanes6=k("imanes", 6), borde=k("borde", 6), plato=k("plato", 6),
                coche=k("coche", 7), amg=k("AMG", 7), tres=k("tres", 7),
                mandaselo=k("Mándaselo", 8), potente=k("potente", 8))


# lo que dura la imagen (dejarlo igual que en web/historia.js)
def tramos(T_):
    return dict(
        golpe_v16=T_["v16"] + 0.15,                          # el V16 cae en el plato de la báscula
        discos=(T_["veinte"] + 0.08, 1.45, 20),               # llueven 20 discos: (empieza, dura, cuántos); el brazo queda recto en el último
        bobinas=(T_["encienden"] + 0.02, 1.5, 12),            # la luz corre por el anillo, bobina a bobina
        tres=(T_["tres"] + 0.05, 0.14, 3),                    # salen los tres discos del AMG (uno cada 0,14 s) y encajan 0,5 s después
        arranca=T_["tres"] + 1.25,                            # el coche arranca hacia la cámara
        dentro=T_["mandaselo"] + 0.25)                        # la cámara se mete en el motor de atrás y acaba a ras del disco (bucle)


def sm(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def suave(x, f=6):
    """Sin escalones (paso bajo) y sin arrancar de cero: el filtro empieza ya en el primer valor (si no, el bucle tendría un «arranque»)."""
    return so.lp(x - x[0], f, 1) + x[0]


def zumbido(giro, f0=110.0, f1=1000.0, seed=21, fase_fin=None):
    """Motor eléctrico de flujo axial: zumbido limpio que sube con el giro (0–1): la nota del rotor, su octava, un subarmónico que le da
    cuerpo y un poco del silbido del inversor. Giro 0 = silencio. fase_fin = muestra en la que la fase debe volver a cero (bucle sin costura:
    se corrige la frecuencia, menos de 1 Hz, en el último segundo y medio antes de esa muestra)."""
    r = np.random.default_rng(seed); n = len(giro)
    f = f0 + (f1 - f0) * giro
    if fase_fin:
        ph_fin = 2 * np.pi * f[:fase_fin].sum() / SR; per = 4 * np.pi           # el subarmónico (½) también tiene que cerrar
        d = ph_fin % per; adj = -d if d < per / 2 else per - d
        L = int(1.5 * SR); f[fase_fin - L:fase_fin] += adj / (2 * np.pi) / (L / SR)
    ph = 2 * np.pi * np.concatenate([[0.0], np.cumsum(f)[:-1]]) / SR
    y = np.sin(ph) * 0.55 + np.sin(2 * ph + 0.7) * 0.22 + np.sin(0.5 * ph) * 0.30 + np.sin(3 * ph + 0.2) * 0.08
    inv = so.bp(r.standard_normal(n), 6000, 9000) * 0.03 * giro
    return (y + inv) * np.clip(giro * 4, 0, 1)


def bobina(f=180.0, seed=0):
    """Una bobina que se enciende: «zup» eléctrico corto (zumbido que se corta) con un chasquido suave al principio."""
    r = np.random.default_rng(seed); n = int(0.11 * SR); t = np.arange(n) / SR
    y = np.tanh(3 * np.sin(2 * np.pi * f * t)) * 0.35 + np.sin(2 * np.pi * 2 * f * t) * 0.25
    y = so.lp(y, 2800) * np.exp(-t / 0.035) * np.minimum(1, t / 0.002)
    chasquido = so.hp(r.standard_normal(n), 3000) * np.exp(-t / 0.004) * 0.35
    return y + chasquido


def puerta_gira(dur, r0=0.9, r1=7.5, seed=23):
    """La puerta que se abre de golpe y no para de girar: un «vuuum» de aire por vuelta, cada vez más seguido y más agudo."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    rate = r0 + (r1 - r0) * u ** 1.5                                  # vueltas por segundo
    env = (0.5 + 0.5 * np.cos(2 * np.pi * np.cumsum(rate) / SR)) ** 4   # un soplo por vuelta
    ruido = r.standard_normal(n)
    y = (so.bp(ruido, 180, 800) * (1 - u) + so.bp(ruido, 500, 2400) * u) * env * (0.5 + 0.5 * u)
    return so.norma(y)


def cama(T_, Z, n):
    """Los dos zumbidos: el disco (flujo axial) y el motor normal de la frase 5. Tras FIN, lo del principio (bucle)."""
    t = np.arange(n) / SR
    G = [(0.0, 0.5), (T_["mil"] - 0.05, 0.5), (T_["caballos"] + 0.35, 1.0), (4.60, 1.0),
         (5.45, 0.0),                                                                                     # «mil caballos»: se embala; sube a la báscula y se posa parado (dir2: 4,55 → 5,45)
         (T_["imanes4"] - 0.17, 0.0), (T_["persiguen"] + 0.3, 0.55), (20.80, 0.55),                     # los imanes persiguen a la luz: arrancan (main.js: wPlatos)
         (21.40, 0.0),                                                                                    # frenan y se cierran (dir5: 20,8 → 21,4)
         (T_["plato"] - 0.25, 0.0), (T_["plato"] + 0.9, 1.0), (T_["coche"] - 0.6, 1.0), (T_["coche"], 0.55),   # la puerta hecha plato se embala
         (Z["arranca"] - 0.05, 0.55), (Z["arranca"] + 0.9, 1.0), (Z["dentro"] + 0.2, 1.0), (Z["dentro"] + 1.2, 0.5),
         (END, 0.5), (END + 2.0, 0.5)]
    giro = np.clip(suave(np.interp(t, *zip(*G))), 0, 1)
    disco = so.norma(zumbido(giro, fase_fin=int(round(END * SR))), 1.0)
    # el motor normal (frase 5): sus imanes, cerca del eje, giran en los rayos X
    g2 = np.clip(suave(np.interp(t, [0, T_["tiene"] - 0.05, T_["tiene"] + 0.4, T_["puerta5"] - 0.2, T_["puerta5"] + 0.3, END + 2],
                                 [0, 0, 0.35, 0.35, 0, 0])), 0, 1)
    normal = so.norma(zumbido(g2, 80.0, 620.0, seed=31) + 1e-9, 1.0) * 0.8
    return disco + normal


def sfx_track(path):
    from engine import sfx
    out = np.zeros(int((END + 1) * SR))
    T_ = times(); Z = tramos(T_)

    def mezcla(x, t0, g=1.0):
        sfx.mix(out, x, max(0.0, t0), g)

    def put(name, t0, dur, g=1.0, fade_=0.08, start=0.0, rate=1.0):
        x = sample(name)[int(start * SR):]
        if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
        x = x[:max(1, int(dur * SR))].copy()
        fi = min(len(x), int(0.004 * SR)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade_ * SR)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        mezcla(x, t0, g)

    # la cama: el zumbido del motor, bajo la voz; algo más alto donde no habla nadie. Cierra en fase con el principio (bucle sin costura)
    nE = int(round(END * SR)); t = np.arange(nE) / SR
    habla = np.zeros(nE)
    for l in LINES: habla = np.maximum(habla, sm(t, l["start"] - 0.15, l["start"] + 0.05) * (1 - sm(t, l["end"] + 0.05, l["end"] + 0.35)))
    habla = np.maximum(habla, sm(t, END - 0.45, END - 0.02) * habla[0])      # el final acaba al nivel del principio (la voz empieza en el 0)
    mezcla(cama(T_, Z, nE) * (0.18 - 0.11 * habla), 0.0)

    # 1 · «trece kilos»: «12,7 KG» se escribe con luz en el suelo; «mil caballos»: el contador sube y el disco se embala
    put("robot_neuronas/monta", T_["motor"] + 0.12, 0.6, 0.20, 0.2)          # «motor»: el motor abierto se cierra de golpe (main.js: M.motor + 0,10)
    put("robot_neuronas/dibujo", T_["trece"] + 0.02, 1.1, 0.14, 0.3)
    put("gta6/contador", T_["mil"] + 0.02, 1.2, 0.13, 0.3)
    # 2 · el disco sube a la báscula y se posa en su plato (dir2.js: ARRANCA 4,55 · POSA 5,45)
    put("cerradura/whoosh", 4.50, 0.5, 0.07, 0.2)
    put("cerradura/clunk", 5.44, 0.4, 0.10, 0.2)
    #     el V16 cae en la báscula (golpe grave y resonancia de metal); el disco sale despedido y vuelve; «252 KG»; llueven 20 discos
    put("cerradura/whoosh", Z["golpe_v16"] - 0.32, 0.4, 0.08, 0.15)
    put("robo_banco/hormigon", Z["golpe_v16"], 0.8, 0.50, 0.3)
    put("cerradura/metal", Z["golpe_v16"] + 0.01, 1.2, 0.16, 0.5)
    put("tapas/vuela", Z["golpe_v16"] + 0.05, 0.6, 0.10, 0.2)
    put("cerradura/clunk", Z["golpe_v16"] + 0.70, 0.5, 0.16, 0.2)
    put("lanzamiento/cifra", T_["bugatti"] + 0.02, 0.4, 0.12, 0.15)
    a, d, k = Z["discos"]; rng = np.random.default_rng(20)
    for i in range(k):
        ti = a + d * (i / (k - 1)) ** 0.85
        put("economia/moneda_sola", ti, 0.13, 0.20 + 0.04 * (i == k - 1), 0.06, rate=0.72 + 0.12 * rng.random())
    put("cerradura/alineado", a + d + 0.04, 0.7, 0.14, 0.3)                   # el brazo queda recto
    # 3 · se levanta la puerta de acero, se abre y la cámara la cruza (corte en la oscuridad)
    put("economia/whoosh_largo", T_["truco"] - 0.05, 0.9, 0.10, 0.3)
    put("robo_banco/puerta", T_["abrir"] - 0.05, 2.0, 0.30, 0.5)
    put("cerradura/zambullida", T_["puerta3"] + 0.55, 0.8, 0.16, 0.3)
    # 4 · dentro: el motor despiezado; la luz corre bobina a bobina; «y los imanes»: la cámara se va atrás y arriba (el motor entero) y los
    #     imanes persiguen a la luz
    put("robot_neuronas/despiece", T_["dentro"] - 0.02, 1.0, 0.20, 0.3)
    put("economia/linea", T_["bobinas"] + 0.02, 0.6, 0.08, 0.2)
    a, d, k = Z["bobinas"]
    for i in range(k):
        mezcla(bobina(170 + 9 * i, seed=i), a + d * i / k, 0.11)
    put("quimica/encendido", Z["bobinas"][0] - 0.05, 1.2, 0.10, 0.4)
    put("cerradura/whoosh_largo", T_["imanes4"] - 0.30, 0.9, 0.05, 0.3)     # la cámara se aleja (main.js: 17,62 → 18,5)
    put("economia/linea", T_["imanes4"] + 0.02, 0.6, 0.08, 0.2)
    put("robo_banco/linea", T_["persiguen"] - 0.05, 1.0, 0.14, 0.4)
    # 5 · se cierra (clac) y llega el motor normal; rayos X; cota «r»; la cota se hace puerta; la flecha empuja junto a las bisagras:
    #     cruje y apenas se mueve; el medidor al rojo
    put("robot_neuronas/monta", 20.99, 0.6, 0.20, 0.2)                         # clac del disco al cerrarse (dir5.js: TCLAC = 21,00)
    put("cerradura/whoosh", T_["normal"] - 0.05, 0.5, 0.07, 0.2)
    put("medicina/negatoscopio", T_["tiene"] + 0.02, 0.8, 0.16, 0.3)
    put("robo_banco/regla", T_["eje"] + 0.02, 0.6, 0.14, 0.2)
    put("medicina/whoosh_largo", T_["puerta5"] - 0.1, 0.9, 0.07, 0.3)
    put("avion/flecha", T_["bisagras"] - 0.20, 0.5, 0.12, 0.15)
    put("lanzamiento/tension", T_["bisagras"] + 0.02, 1.3, 0.20, 0.4)
    put("tapas/medidor", T_["bisagras"] + 0.15, 1.0, 0.14, 0.3)
    # 6 · la flecha va al pomo: la puerta se abre de golpe y no para de girar hasta hacerse un plato; cota «R»; el disco se embala
    put("avion/flecha", T_["empuja"] + 0.02, 0.5, 0.12, 0.15)
    put("cerradura/puerta_vuela", T_["pomo"] + 0.02, 1.2, 0.30, 0.4)
    a6 = T_["pomo"] + 0.45; d6 = T_["plato"] + 0.3 - a6; pg = puerta_gira(d6); tg = np.arange(len(pg)) / SR
    mezcla(pg * (1 - sm(tg, d6 - 0.5, d6)), a6, 0.18)
    put("robo_banco/regla", T_["borde"] + 0.02, 0.6, 0.14, 0.2)
    put("cerradura/alineado", T_["plato"] + 0.02, 0.7, 0.14, 0.3)
    put("robot_neuronas/monta", T_["plato"] + 0.94, 0.6, 0.22, 0.2)          # el motor se cierra de golpe sobre el plato (dir6.js: T.clac ≈ 31,20)
    # 7 · el coche se dibuja con luz y se vuelve de cristal; salen los tres discos y encajan; «1.169 CV»; el coche arranca hacia la cámara
    put("robot_neuronas/dibujo", T_["coche"] + 0.02, 1.1, 0.14, 0.3)
    put("ade/holograma", T_["coche"] + 0.55, 0.9, 0.12, 0.3)
    a, d, k = Z["tres"]
    for i in range(k):
        put("tapas/vuela", a + d * i, 0.5, 0.10, 0.15, rate=1.0 + 0.08 * i)
        put("cerradura/clunk", a + d * i + 0.5, 0.5, 0.18, 0.2)
    put("gta6/contador", a + d * (k - 1) + 0.55, 1.2, 0.12, 0.3)
    put("cerradura/whoosh_largo", Z["arranca"] + 0.35, 1.1, 0.18, 0.4)
    # 8 · la cámara se mete en el motor de atrás y acaba a ras del disco (el fotograma 0)
    put("cerradura/zambullida", Z["dentro"] - 0.05, 0.8, 0.14, 0.3)
    put("robot_neuronas/despiece", Z["dentro"] + 0.48, 0.9, 0.12, 0.3)       # el motor suelto se abre (coche.js: T.suelta + 0,40) → fotograma 0
    sfx.write(path, out[:nE], drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "motor_disco.mp4")):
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


AFILTRO = ("[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[v];[2:a]volume=0.8[s];"
           "[v][s]amix=inputs=2:duration=first:normalize=0,volume=1.9dB,alimiter=limit=0.89:level=false[a]")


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
        sfx_track(os.path.join(ROOT, "out", "sfx.wav")); print({k: round(v, 2) for k, v in times().items()})
    elif len(sys.argv) > 1 and sys.argv[1] == "--audio":
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        solo_audio()
    elif len(sys.argv) > 1:
        main(os.path.join(ROOT, sys.argv[1]))
    else:
        main()
