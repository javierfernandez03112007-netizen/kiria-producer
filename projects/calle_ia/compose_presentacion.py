"""«La IA en la calle» (Granada): la PRESENTACIÓN, el clip de Javi que va justo después del corto en gris del principio.

Grabación: iPhone, vertical 1080 × 1920 a 60 fps, cámara que se acerca andando (estable) y micro inalámbrico en la mano (la voz llega
limpia: el micro ya quita el ruido de la calle). La frase (presentacion.json, palabra a palabra con su segundo; el reconocedor oyó
«tenido la call», pero el soplo de la «s» en 0,32 s y lo que escribió Javi en el chat dicen «salido a la calle»):
    «Hoy hemos salido a la calle de Granada a preguntar a la gente qué opina sobre la inteligencia artificial.»
Edición:
  · corte justo: de 0 s a 4,00 s (la frase acaba en 3,75 s; luego hay un ruidito de boca en 3,94 s que se queda fuera con un fundido);
  · subtítulos palabra a palabra en Impact (la letra del canal), en el tercio de abajo (no tapan la cara ni las manos con el micro);
    «Granada» e «inteligencia artificial» en amarillo;
  · voz a −15 LUFS: filtro de graves, compresión suave y normalización en dos pasadas (la medida primero, luego lineal);
  · el color tal como viene de cámara (sol de tarde en Granada: ya está bien; nada de filtros);
  · la entrada desde el corto en gris: el primer cuarto de segundo pasa de gris a color con un pequeño empuje de cámara que se asienta.
    El «whoosh» del cambio NO va aquí (taparía el «Hoy»): va en el montaje final, justo antes del corte entre el corto y esta presentación.
La grabación original NO se sube al repo (raw/ en .gitignore).

    python3 compose_presentacion.py [--test t1 t2 …]        (SRC=otra/ruta.mov para usar otra copia de la grabación)
"""
import json
import os
import re
import subprocess
import sys

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.fin_draw import eo, hex_bgr  # noqa: E402
from engine.subs import Subs, norm  # noqa: E402

SRC = os.environ.get("SRC", os.path.join(ROOT, "raw", "presentacion_IMG_9059.mov"))
FPS, W, H = 60, 1080, 1920
END = 4.00                       # la última palabra («artificial») acaba en 3,75 s: un respiro corto y corte
N = int(round(END * FPS))
LINES = json.load(open(os.path.join(ROOT, "presentacion.json"), encoding="utf-8"))
GO, WH = "#FFD54A", "#F2F4F6"
KEY = {2: {norm("Granada"): GO}, 6: {norm("inteligencia"): GO, norm("artificial"): GO}}
SUB_Y0 = int(os.environ.get("SUB_Y0", 1430))
T_COLOR, ZOOM0 = 0.25, 1.06      # entrada: de gris a color en 0,25 s, con la cámara que se asienta de 1,06 a 1
SUBS = Subs(LINES, KEY, {}, y=SUB_Y0, size=96, maxw=900, max_words=6, max_chars=40, style="accent", accent=hex_bgr(WH), stroke=8, seguido=True,
            face="impact")


def entrada(img, t):
    """El primer cuarto de segundo: de gris a color y la cámara que se asienta (para entrar desde el corto en gris)."""
    if t >= T_COLOR:
        return img
    u = eo(t / T_COLOR)
    M = cv2.getRotationMatrix2D((W / 2, H * 0.45), 0, ZOOM0 + (1 - ZOOM0) * u)
    img = cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)[..., None]
    return g * (1 - u) + img * u


def frame(img8, fi):
    t = fi / FPS
    img = entrada(img8.astype(np.float32) / 255, t)
    SUBS.draw(img, t)
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)


def decoder():
    # la rotación del iPhone se aplica sola (sale 1080 × 1920); 60 fps constantes; matriz de color BT.709 (la de la grabación)
    return subprocess.Popen(["ffmpeg", "-v", "error", "-i", SRC, "-t", f"{END}", "-vf",
                             "fps=60,scale=in_color_matrix=bt709:in_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=bgr24", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)


VOZ = "highpass=f=80,acompressor=threshold=-24dB:ratio=2.5:attack=5:release=90:makeup=2"


def loudnorm_args():
    """Primera pasada: mide la voz ya filtrada; devuelve el loudnorm lineal que la deja en −15 LUFS."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", SRC, "-t", f"{END}", "-af",
                        VOZ + ",loudnorm=I=-15:TP=-1.5:LRA=7:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr).group(0))
    return (f"loudnorm=I=-15:TP=-1.5:LRA=7:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
            f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")


def main(dst=os.path.join(ROOT, "out", "presentacion.mp4")):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    af = (f"[1:a]atrim=0:{END},asetpts=PTS-STARTPTS,{VOZ},{loudnorm_args()},aresample=48000,"
          f"afade=t=out:st={END - 0.14:.2f}:d=0.08,aformat=channel_layouts=stereo,apad[a]")
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-i", SRC, "-filter_complex", af, "-map", "0:v", "-map", "[a]",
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
