"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «La central del Niágara» (De niño, Nikola Tesla imaginó una rueda gigante movida por
las cataratas del Niágara). Base: el primer plano de la historia (la rueda de 27 m delante de la cortina de agua), un fotograma del render bueno
(out/frames). Encima, el gancho en Impact (la letra de los subtítulos), sobre la cresta de la catarata: «DE NIÑO, TESLA IMAGINÓ ESTO» en blanco
y «Y LO VIO HECHO REALIDAD» en amarillo (el color de las palabras clave). «Lo vio hecho realidad» sale de su frase de 1919: «Treinta años
después, vi mis ideas hechas realidad en el Niágara» (FUENTES.md, punto 8).
    python3 portada.py            (compone con out/frames/f%05d.jpg del instante T)"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y = 1080, 1920, 230
T = float(sys.argv[1]) if len(sys.argv) > 1 else 0.5
FRAME = os.path.join(ROOT, "out", "frames", "f%05d.jpg" % round(T * 60))
LINES = [("DE NIÑO, TESLA IMAGINÓ ESTO", (245, 245, 245), 330), ("Y LO VIO HECHO REALIDAD", (255, 213, 74), 460)]   # (texto, color, centro en y)
ANCHO = 980                                                  # las dos líneas, como mucho de este ancho (y del mismo tamaño de letra)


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
    main()
