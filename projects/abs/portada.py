"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «El ABS» (Frenas de golpe, el pedal vibra… y es tu coche soltando el freno).
Base: el primer plano de la historia (la rueda de noche en la calle mojada) en el instante en que la pinza muerde el disco (t = 0,8 s),
a resolución completa. Encima, el gancho en Impact (la letra de los subtítulos), sobre el cielo y los árboles oscuros de arriba:
«SI EL PEDAL VIBRA,» en blanco y «TU COCHE SUELTA EL FRENO» en amarillo (el color de las palabras clave de los subtítulos).
    python3 portada.py --render      (saca out/cover/f00048.jpg con la escena y compone)
    python3 portada.py               (solo compone)"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y, T = 1080, 1920, 285, 0.8
FRAME = os.path.join(ROOT, "out", "cover", "f%05d.jpg" % round(T * 60))
LINES = [("SI EL PEDAL VIBRA,", (245, 245, 245), 430), ("TU COCHE SUELTA EL FRENO", (255, 213, 74), 560)]   # (texto, color, centro en y)
ANCHO = 960                                                  # las dos líneas, como mucho de este ancho (y del mismo tamaño de letra)


def render():
    env = dict(os.environ, LABINIT="window.NOLAB=1", FPS="60", PR="1")
    subprocess.run(["node", "web/capture.mjs", "out/cover", str(T)], cwd=ROOT, env=env, check=True)


def tam():
    s = 160
    while s > 40:
        f = ImageFont.truetype(FONT, s)
        if max(f.getbbox(t)[2] - f.getbbox(t)[0] for t, _, _ in LINES) <= ANCHO:
            return s
        s -= 2
    return s


def text(img, dy):
    f = ImageFont.truetype(FONT, tam())
    sh = Image.new("L", img.size, 0); ds = ImageDraw.Draw(sh); d = ImageDraw.Draw(img)
    for s, col, y in LINES:
        ds.text((W / 2, y + dy + 10), s, font=f, fill=220, anchor="mm", stroke_width=10)
    sh = sh.filter(ImageFilter.GaussianBlur(18)); img.paste(Image.new("RGB", img.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.75)))
    for s, col, y in LINES:
        d.text((W / 2, y + dy), s, font=f, fill=col, anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0))


def main():
    base = Image.open(FRAME).convert("RGB").resize((W, H))
    img = base.copy(); text(img, 0); img.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    m = base.crop((0, MINI_Y, W, MINI_Y + 1350)); text(m, -MINI_Y); m.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg · miniatura → out/miniatura.jpg (letra %d)" % tam())


if __name__ == "__main__":
    if "--render" in sys.argv:
        render()
    main()
