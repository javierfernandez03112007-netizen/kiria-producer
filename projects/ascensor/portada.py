"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «El ascensor de Otis». Base: el primer fotograma del gancho (Otis de pie en la
plataforma, en lo alto del palacio de cristal de 1854, el hacha levantada junto a la cuerda y la multitud abajo), del render bueno
(out/frames). Encima, la frase del gancho en Impact (la letra de los subtítulos; RECETA: «portada con la frase del gancho en grande»):
«HA PEDIDO QUE LE CORTEN» en blanco y «LA CUERDA» en amarillo (el color de las palabras clave). FUENTES.md.
    python3 portada.py [T]        (compone con out/frames/f%05d.jpg del instante T; por defecto 0,1 s)"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y = 1080, 1920, 72
T = float(sys.argv[1]) if len(sys.argv) > 1 else 0.1
FRAME = os.path.join(ROOT, "out", "frames", "f%05d.jpg" % round(T * 60))
# (texto, color, centro en y): abajo, sobre la multitud (sin tapar a Otis, el hacha ni la cuerda) — se ajusta al ver el fotograma
LINES = [("HA PEDIDO QUE LE CORTEN", (245, 245, 245), 1330), ("LA CUERDA", (255, 213, 74), 1470)]
MINI_DY = -120                                               # en la miniatura (recorte 4:5 desde arriba), algo más arriba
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
    m = base.crop((0, MINI_Y, W, MINI_Y + 1350)); text(m, MINI_DY - MINI_Y); m.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg · miniatura → out/miniatura.jpg (letra %d)" % tam())


if __name__ == "__main__":
    main()
