"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «La carretera que carga». Base: el primer fotograma del vídeo (out/frames/f00000.jpg:
el coche rojo de frente a 90 km/h y, delante, las bobinas de cobre bajo el asfalto de cristal), así la portada es justo donde empieza el
vídeo y no hace falta otro render. Texto: la frase del gancho en Impact (la letra de los subtítulos; RECETA: «portada con la frase del
gancho en grande»), en blanco, y «MIENTRAS CIRCULAN» en amarillo (el color de las palabras clave), sobre el cielo.
    python3 portada.py"""
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y = 1080, 1920, 120
WH, GO = (245, 245, 245), (255, 213, 74)
# (texto, color, centro en y, escala)
LINES = [("FRANCIA YA CARGA", WH, 250, 1.0), ("LOS ELÉCTRICOS", WH, 385, 1.0), ("MIENTRAS CIRCULAN", GO, 535, 1.1)]
LINES_45 = [(s, c, y, k) for (s, c, _, k), y in zip(LINES, (115, 245, 390))]
ANCHO = 960                                       # ninguna línea más ancha que esto


def tam(lines):
    s = 160
    while s > 40:
        if max(ImageFont.truetype(FONT, round(s * k)).getbbox(t)[2] - ImageFont.truetype(FONT, round(s * k)).getbbox(t)[0]
               for t, _, _, k in lines) <= ANCHO:
            return s
        s -= 2
    return s


def text(img, lines):
    s0 = tam(lines)
    sh = Image.new("L", img.size, 0); ds = ImageDraw.Draw(sh); d = ImageDraw.Draw(img)
    for s, col, y, k in lines:
        ds.text((W / 2, y + 10), s, font=ImageFont.truetype(FONT, round(s0 * k)), fill=220, anchor="mm", stroke_width=10)
    sh = sh.filter(ImageFilter.GaussianBlur(18)); img.paste(Image.new("RGB", img.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.55)))
    for s, col, y, k in lines:
        d.text((W / 2, y), s, font=ImageFont.truetype(FONT, round(s0 * k)), fill=col, anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0))
    return s0


def main():
    base = Image.open(os.path.join(ROOT, "out", "frames", "f00000.jpg")).convert("RGB").resize((W, H))
    a = base.copy()
    s1 = text(a, LINES); a.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    b = base.crop((0, MINI_Y, W, MINI_Y + 1350))
    s2 = text(b, LINES_45); b.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg (letra %d) · miniatura → out/miniatura.jpg (letra %d)" % (s1, s2))


if __name__ == "__main__":
    main()
