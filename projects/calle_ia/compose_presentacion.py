"""«La IA en la calle» (Granada): la PRESENTACIÓN, el clip de Javi que va justo después del corto en gris del principio.

Grabación: iPhone, vertical 1080 × 1920 a 60 fps, cámara que se acerca andando (estable) y micro inalámbrico en la mano (la voz llega
limpia: el micro ya quita el ruido de la calle). La frase (presentacion.json, palabra a palabra con su segundo; el reconocedor oyó
«tenido la call», pero el soplo de la «s» en 0,32 s y lo que escribió Javi en el chat dicen «salido a la calle»):
    «Hoy hemos salido a la calle de Granada a preguntar a la gente qué opina sobre la inteligencia artificial.»
Edición:
  · corte justo: de 0 s a 4,00 s (la frase acaba en 3,75 s; luego hay un ruidito de boca en 3,94 s que se queda fuera con un fundido);
  · entra directamente en color, sin nada gris (Javi, 6-12: va JUSTO DESPUÉS del corto en gris; el cambio lo hace el propio corte, y
    el «whoosh» de ese corte va en el montaje final, que aquí taparía el «Hoy»);
  · títulos grandes DETRÁS de Javi (él los tapa con la cabeza y el pelo) y pegados a la calle: se mueven con ella mientras la cámara
    se acerca, así que crecen menos que él. La silueta y el movimiento de la calle salen de mascara.py (out/mask, out/track_*.json):
      «GRANADA» cuando lo dice (0,96 s): las letras suben una tras otra y se van hacia arriba en «a la gente»;
      «IA» en «inteligencia» (2,80 s): entra de golpe (de 1,35× a su tamaño, con un pequeño rebote) con un golpe de cámara del 3 %;
  · subtítulos palabra a palabra en Impact (la letra del canal), en el tercio de abajo (no tapan la cara ni las manos con el micro);
    «Granada» e «inteligencia artificial» en amarillo;
  · voz a −15 LUFS: filtro de graves, compresión suave y normalización en dos pasadas (la medida primero, luego lineal); debajo, de la
    biblioteca del canal (assets/sfx), un «whoosh» con las letras de GRANADA y un golpe grave con IA; limitador a −1,5 dBFS;
  · el color tal como viene de cámara (sol de tarde en Granada: ya está bien; nada de filtros).
La grabación original NO se sube al repo (raw/ en .gitignore).

    python3 mascara.py                                   (una vez: siluetas y seguimiento)
    python3 compose_presentacion.py [--test t1 t2 …]     (SRC=otra/ruta.mov para usar otra copia de la grabación)
"""
import json
import os
import re
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.fin_draw import clamp, eback, eo, hex_bgr  # noqa: E402
from engine.subs import Subs, norm  # noqa: E402

SRC = os.environ.get("SRC") or next((q for q in (os.path.join(ROOT, "raw", n) for n in ("presentacion_IMG_9059.mov", "IMG_9059.mov"))
                                     if os.path.exists(q)), os.path.join(ROOT, "raw", "IMG_9059.mov"))
FPS, W, H = 60, 1080, 1920
END = 4.00                       # la última palabra («artificial») acaba en 3,75 s: un respiro corto y corte
N = int(round(END * FPS))
LINES = json.load(open(os.path.join(ROOT, "presentacion.json"), encoding="utf-8"))
GO, WH = "#FFD54A", "#F2F4F6"
KEY = {2: {norm("Granada"): GO}, 6: {norm("inteligencia"): GO, norm("artificial"): GO}}
SUB_Y0 = int(os.environ.get("SUB_Y0", 1430))
SUBS = Subs(LINES, KEY, {}, y=SUB_Y0, size=96, maxw=900, max_words=6, max_chars=40, style="accent", accent=hex_bgr(WH), stroke=8, seguido=True,
            face="impact")
ANTON = os.path.join(ROOT, "..", "..", "engine", "fonts", "Anton-Regular.woff")

# Los títulos, en coordenadas del fotograma en que aparecen (t0). «zona»: la calle que sigue mascara.py para pegarlos a ella.
TITULOS = [
    dict(nombre="GRANADA", texto="GRANADA", size=293, color="#FFFFFF", cx=540, base=1012, t0=0.90, escalon=0.035, subida=0.30,
         t_fuera=1.80, escalon_fuera=0.02, fuera=0.20, zona=(0, 600, W, 1040)),
    dict(nombre="IA", texto="IA", size=820, color=GO, cx=540, base=1075, t0=2.72, golpe=0.24, espacio=24, zona=(100, 250, 980, 1080)),
]
T_GOLPE, GOLPE = 2.80, 0.03      # el golpe de cámara al caer «IA» (con el sonido grave): +3 % que vuelve en 0,4 s

# Las MINIATURAS de la gente a la que se pregunta (Javi, 15-12: en «a preguntar a la gente»): seis tarjetas con la cara de cada uno
# hablando (en movimiento, de su propio tramo), detrás de Javi y pegadas a la calle como GRANADA; salen una tras otra en «gente» y la
# «IA» las echa fuera de la pantalla al caer. (persona de montaje.GENTE, centro x, y en el fotograma de GRANADA, giro en grados)
# (las dos de en medio, las últimas: así no se mezclan con las letras de GRANADA, que se van hacia arriba hasta 2,1 s)
MINIS = [("gris", 195, 500, -7, 1.76), ("gorra", 885, 470, 6, 1.81), ("barba", 215, 1250, -4, 1.86), ("cocinero", 865, 1230, 7, 1.91),
         ("cardigan", 150, 880, 4, 2.00), ("chaqueta", 930, 850, -5, 2.05)]
MINI_T0, MINI_POP, MINI_FUERA, MINI_SALIDA = 1.76, 0.22, 2.72, 0.17
MINI_W, MINI_H, MINI_BORDE, MINI_R = 230, 300, 10, 22
CENTRO_GOLPE = (540, 900)        # hacia su cara


def letra(ch, font, color):
    """Una letra con su sombra suave, en color premultiplicado + opacidad (float32); y dónde cae su origen (izquierda, línea base)."""
    x0, y0, x1, y1 = font.getbbox(ch, anchor="ls")
    pad = 64
    im = Image.new("L", (x1 - x0 + 2 * pad, y1 - y0 + 2 * pad), 0)
    ImageDraw.Draw(im).text((pad - x0, pad - y0), ch, font=font, fill=255, anchor="ls")
    a = np.asarray(im, np.float32) / 255
    s = cv2.GaussianBlur(np.roll(a, max(6, font.size // 40), axis=0), (0, 0), max(8, font.size / 22)) * 0.45   # sombra hacia abajo
    A = a + s * (1 - a)
    C = a[..., None] * np.array(hex_bgr(color), np.float32)          # la sombra es negra: no suma color
    return np.dstack([C, A]), (pad - x0, pad - y0)


def preparar(T):
    font = ImageFont.truetype(ANTON, T["size"])
    xs, x, esp = [], 0.0, T.get("espacio", 0)
    for k, ch in enumerate(T["texto"]):
        xs.append(x)
        x += font.getlength(ch) + esp
    ancho = x - esp
    T["cap"] = -font.getbbox("H", anchor="ls")[1]
    T["letras"] = [(letra(ch, font, T["color"]), T["cx"] - ancho / 2 + xk) for ch, xk in zip(T["texto"], xs)]
    T["ref"] = int(round(T["t0"] * FPS))
    p = os.path.join(ROOT, "out", f"track_{T['nombre']}.json")
    T["track"] = {int(k): np.vstack([np.array(v), [0, 0, 1]]) for k, v in json.load(open(p)).items()} if os.path.exists(p) else {}


def anim(T, k, t):
    """Opacidad y transformación (3 × 3, en coordenadas del fotograma de referencia) de la letra k en el segundo t."""
    if T["nombre"] == "GRANADA":
        p = clamp((t - T["t0"] - k * T["escalon"]) / T["subida"])
        q = clamp((t - T["t_fuera"] - k * T["escalon_fuera"]) / T["fuera"])
        dy = (1 - eo(p)) * 0.42 * T["cap"] - q * q * 0.30 * T["cap"]      # sube desde abajo; al irse sigue subiendo
        a = clamp(p / 0.5) * (1 - q)
        return a, np.array([[1, 0, 0], [0, 1, dy], [0, 0, 1]], np.float64)
    p = clamp((t - T["t0"]) / T["golpe"])
    s = 1.35 - 0.35 * eback(p)                                            # de 1,35× a su tamaño, con un pequeño rebote
    cx, cy = T["cx"], T["base"] - T["cap"] / 2
    a = clamp((t - T["t0"]) / 0.07)
    return a, np.array([[s, 0, cx * (1 - s)], [0, s, cy * (1 - s)], [0, 0, 1]], np.float64)


def preparar_minis():
    """Las caras (montaje.cara) y el marco de las tarjetas: blanco con esquinas redondeadas y sombra suave hacia abajo."""
    import montaje
    n = int(round((MINI_FUERA + MINI_SALIDA - MINI_T0) * FPS)) + 2
    w2, h2, pad = MINI_W + 2 * MINI_BORDE, MINI_H + 2 * MINI_BORDE, 40
    def redondo(w, h, r, ss=4):
        im = Image.new("L", (w * ss, h * ss), 0)
        ImageDraw.Draw(im).rounded_rectangle((0, 0, w * ss - 1, h * ss - 1), radius=r * ss, fill=255)
        return np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
    marco = np.zeros((h2 + 2 * pad, w2 + 2 * pad), np.float32)
    marco[pad:pad + h2, pad:pad + w2] = redondo(w2, h2, MINI_R)
    dentro = np.zeros_like(marco)
    dentro[pad + MINI_BORDE:pad + MINI_BORDE + MINI_H, pad + MINI_BORDE:pad + MINI_BORDE + MINI_W] = redondo(MINI_W, MINI_H, MINI_R - 6)
    sombra = np.roll(cv2.GaussianBlur(marco, (0, 0), 13), 12, axis=0) * 0.5
    caras = [montaje.cara(p, n, MINI_W, MINI_H) for p, _, _, _, _ in MINIS]
    return dict(caras=caras, marco=marco, dentro=dentro, sombra=sombra, pad=pad, n=n)


MINI = None


def tarjeta(k, i):
    """La tarjeta k con la cara en su fotograma i: color premultiplicado + opacidad (float32)."""
    m = MINI
    cara = m["caras"][k][min(i, m["n"] - 1)].astype(np.float32) / 255
    h, w = m["marco"].shape
    C = np.zeros((h, w, 3), np.float32)
    p, b = m["pad"], MINI_BORDE
    C[p + b:p + b + MINI_H, p + b:p + b + MINI_W] = cara
    a_card = m["marco"]
    col = (1 - m["dentro"])[..., None] * 0.97 + m["dentro"][..., None] * C          # marco blanco roto, cara dentro
    A = a_card + m["sombra"] * (1 - a_card)
    return np.dstack([col * a_card[..., None], A])


def capa_minis(fi, t):
    if not (MINI_T0 <= t < MINI_FUERA + MINI_SALIDA):
        return None
    global MINI
    if MINI is None:
        MINI = preparar_minis()
    G = TITULOS[0]
    Mt = G["track"].get(fi, np.eye(3))
    out = None
    for k, (_, cx, cy, rot, t0) in enumerate(MINIS):
        if t < t0:
            continue
        p = clamp((t - t0) / MINI_POP)
        s = 0.35 + 0.65 * eback(p)
        a = clamp((t - t0) / 0.06)
        ang = rot - 12 * (1 - eo(p))
        q = clamp((t - MINI_FUERA) / MINI_SALIDA)
        dx, dy = cx - 540, cy - 900                                        # la «IA» las echa hacia fuera, desde el centro
        L_ = np.hypot(dx, dy)
        ox, oy = dx / L_ * 950 * q * q, dy / L_ * 950 * q * q
        s *= 1 + 0.45 * q
        spr = tarjeta(k, int(round((t - MINI_T0) * FPS)))
        h, w = spr.shape[:2]
        R = cv2.getRotationMatrix2D((w / 2, h / 2), ang, s)
        R[:, 2] += (cx + ox - w / 2, cy + oy - h / 2)
        Mf = (Mt @ np.vstack([R, [0, 0, 1]]))[:2]
        L = cv2.warpAffine(spr, Mf, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT) * a
        out = L if out is None else L + out * (1 - L[..., 3:4])
    return out


def capa(fi, t):
    """Los títulos de este fotograma (color premultiplicado + opacidad), ya pegados a la calle; None si no hay ninguno.
    Orden de abajo arriba: GRANADA, las miniaturas, IA."""
    out = None
    for T in TITULOS:
        if T["nombre"] == "IA":
            Lm = capa_minis(fi, t)
            if Lm is not None:
                out = Lm if out is None else Lm + out * (1 - Lm[..., 3:4])
        if t < T["t0"] or (T.get("t_fuera") and t > T["t_fuera"] + T["escalon_fuera"] * len(T["texto"]) + T["fuera"]):
            continue
        Mt = T["track"].get(fi, np.eye(3))
        for k, ((spr, (ox, oy)), xk) in enumerate(T["letras"]):
            a, Ma = anim(T, k, t)
            if a <= 0:
                continue
            Ms = np.array([[1, 0, xk - ox], [0, 1, T["base"] - oy], [0, 0, 1]], np.float64)   # la letra en su sitio
            L = cv2.warpAffine(spr, (Mt @ Ma @ Ms)[:2], (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT) * a
            out = L if out is None else L + out * (1 - L[..., 3:4])
    return out


def golpe(img, t):
    """El golpe de cámara al caer «IA»: +3 % en dos fotogramas que vuelve en 0,4 s."""
    u = t - T_GOLPE
    if u < 0 or u > 0.45:
        return img
    z = 1 + GOLPE * (clamp(u / 0.034) * (1 - eo(clamp((u - 0.034) / 0.4))))
    if z <= 1.0005:
        return img
    cx, cy = CENTRO_GOLPE
    M = np.array([[z, 0, cx * (1 - z)], [0, z, cy * (1 - z)]], np.float64)
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)


def mascara(fi):
    m = cv2.imread(os.path.join(ROOT, "out", "mask", f"m{fi:04d}.png"), cv2.IMREAD_GRAYSCALE)
    return None if m is None else m.astype(np.float32) / 255


def detras(img, L, m):
    """Pone los títulos DETRÁS de él. En el borde (pelo) cada píxel es mezcla de él y de la calle: I = m·él + (1 − m)·calle; solo se
    cambia la parte de la calle (por la calle con el título encima), con la calle de ese borde sacada de la de alrededor. Si no, el
    color del título se come también el pelo y sale un halo amarillo o blanco alrededor de la cabeza."""
    if m is None:
        return img * (1 - L[..., 3:4]) + L[..., :3]
    v = (1 - m)[..., None]
    w = v * v
    calle = cv2.GaussianBlur(img * w, (0, 0), 8) / np.maximum(cv2.GaussianBlur(w, (0, 0), 8)[..., None], 1e-4)
    k = v ** 4                                                             # fuera de él la calle es la propia imagen
    calle = img * k + calle * (1 - k)
    return np.clip(img + v * (L[..., :3] - L[..., 3:4] * calle), 0, 1)


def frame(img8, fi):
    t = fi / FPS
    img = img8.astype(np.float32) / 255
    L = capa(fi, t)
    if L is not None:
        img = detras(img, L, mascara(fi))
    img = golpe(img, t)
    SUBS.draw(img, t)
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)


def decoder():
    # la rotación del iPhone se aplica sola (sale 1080 × 1920); 60 fps constantes; matriz de color BT.709 (la de la grabación)
    return subprocess.Popen(["ffmpeg", "-v", "error", "-i", SRC, "-t", f"{END}", "-vf",
                             "fps=60,scale=in_color_matrix=bt709:in_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=bgr24", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)


VOZ = "highpass=f=80,acompressor=threshold=-24dB:ratio=2.5:attack=5:release=90:makeup=2"
SFX = [  # (archivo de assets/sfx, segundo en que empieza, ganancia): el «whoosh» tiene su pico a 0,1–0,2 s; el golpe, al principio
    ("whoosh.mp3", 0.84, 0.12),
    ("pop.mp3", MINI_T0 - 0.01, 0.45),                     # las miniaturas
    ("impacto.mp3", T_GOLPE - 0.01, 0.42),
]


def loudnorm_args():
    """Primera pasada: mide la voz ya filtrada; devuelve el loudnorm lineal que la deja en −15 LUFS."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", SRC, "-t", f"{END}", "-af",
                        VOZ + ",loudnorm=I=-15:TP=-1.5:LRA=7:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr).group(0))
    return (f"loudnorm=I=-15:TP=-1.5:LRA=7:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
            f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")


def audio_graph():
    g = [f"[1:a]atrim=0:{END},asetpts=PTS-STARTPTS,{VOZ},{loudnorm_args()},aresample=48000,aformat=channel_layouts=stereo[voz]"]
    for k, (_, at, gain) in enumerate(SFX):
        ms = int(round(at * 1000))
        g.append(f"[{k + 2}:a]aresample=48000,aformat=channel_layouts=stereo,volume={gain},adelay={ms}|{ms}[s{k}]")
    ins = "[voz]" + "".join(f"[s{k}]" for k in range(len(SFX)))
    g.append(f"{ins}amix=inputs={len(SFX) + 1}:normalize=0:duration=first,alimiter=limit=0.84:level=0:attack=2:release=60,"
             f"afade=t=out:st={END - 0.14:.2f}:d=0.08,apad[a]")
    return ";".join(g)


def main(dst=os.path.join(ROOT, "out", "presentacion.mp4")):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    sfx_in = sum((["-i", os.path.join(ROOT, "assets", "sfx", f)] for f, _, _ in SFX), [])
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-i", SRC, *sfx_in, "-filter_complex", audio_graph(), "-map", "0:v", "-map", "[a]",
                            "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "17",
                            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
                            "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{END}", "-movflags", "+faststart", dst], stdin=subprocess.PIPE)
    dec, n = decoder(), 0
    while n < N:
        buf = dec.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        enc.stdin.write(frame(np.frombuffer(buf, np.uint8).reshape(H, W, 3), n).tobytes())
        n += 1
    dec.stdout.close(); dec.wait()
    enc.stdin.close(); enc.wait()
    print(f"presentación → {dst} ({n} fotogramas, {n / FPS:.2f} s)")


for _T in TITULOS:
    preparar(_T)

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--test":
        ts = [float(x) for x in sys.argv[2:]]
        out = os.path.join(ROOT, "out", "ctest"); os.makedirs(out, exist_ok=True)
        dec, n = decoder(), 0
        while ts and n < N:
            buf = dec.stdout.read(W * H * 3)
            if len(buf) < W * H * 3:
                break
            if any(abs(n - round(t * FPS)) < 0.5 for t in ts):
                cv2.imwrite(os.path.join(out, f"c{n / FPS:05.2f}.jpg"), frame(np.frombuffer(buf, np.uint8).reshape(H, W, 3), n), [cv2.IMWRITE_JPEG_QUALITY, 92])
            n += 1
        dec.kill()
    else:
        main()
