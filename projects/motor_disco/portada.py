"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «El motor de 13 kilos». Base: el fotograma de 1,0 s del vídeo bueno (el motor de flujo
axial abierto, sus tres capas —plato de imanes, anillo de bobinas de cobre, plato de imanes— cerrándose; arriba queda negro para el texto).
Encima, el gancho en Impact (la letra de los subtítulos; RECETA: «portada con la frase del gancho en grande»): «12,7 KILOS…» en blanco (el peso exacto, el mismo rótulo que en el vídeo) y
«Y MÁS DE 1.000 CV» en amarillo (el color de las palabras clave). Las cifras, en FUENTES.md (12,7 kg; 750 kW ≈ 1.020 CV de pico).
    python3 portada.py [T]              (T por defecto 1,0 s; usa out/frames/f%05d.jpg, el vídeo bueno a 60 fps)"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y = 1080, 1920, 80
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
T = float(ARGS[0]) if ARGS else 1.0
FRAME = os.path.join(ROOT, "out", "frames", "f%05d.jpg" % round(T * 60))
# (texto, color, centro en y, escala): arriba, sobre el negro del estudio (el motor queda en el centro); la cifra del peso, más grande.
# Con aire hasta el plato de arriba (a 270/450 la línea amarilla lo tocaba, 10-12); la miniatura recorta desde MINI_Y con el texto igual.
LINES = [("12,7 KILOS…", (245, 245, 245), 215, 1.45), ("Y MÁS DE 1.000 CV", (255, 213, 74), 395, 1.0)]
ANCHO = 960                                    # ninguna línea más ancha que esto


def tam():
    s = 170
    while s > 40:
        if max(ImageFont.truetype(FONT, round(s * k)).getbbox(t)[2] - ImageFont.truetype(FONT, round(s * k)).getbbox(t)[0]
               for t, _, _, k in LINES) <= ANCHO:
            return s
        s -= 2
    return s


def text(img, dy):
    s0 = tam()
    sh = Image.new("L", img.size, 0); ds = ImageDraw.Draw(sh); d = ImageDraw.Draw(img)
    for s, col, y, k in LINES:
        ds.text((W / 2, y + dy + 10), s, font=ImageFont.truetype(FONT, round(s0 * k)), fill=220, anchor="mm", stroke_width=10)
    sh = sh.filter(ImageFilter.GaussianBlur(18)); img.paste(Image.new("RGB", img.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.55)))
    for s, col, y, k in LINES:
        d.text((W / 2, y + dy), s, font=ImageFont.truetype(FONT, round(s0 * k)), fill=col, anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0))


def main():
    base = Image.open(FRAME).convert("RGB").resize((W, H))
    img = base.copy(); text(img, 0); img.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    m = base.crop((0, MINI_Y, W, MINI_Y + 1350)); text(m, -MINI_Y); m.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg · miniatura → out/miniatura.jpg (letra %d)" % tam())


if __name__ == "__main__":
    main()
