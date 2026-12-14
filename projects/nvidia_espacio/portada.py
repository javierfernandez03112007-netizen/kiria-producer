"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «IA en el espacio». Base: un fotograma del plano héroe de la frase 7 (el satélite entero
con los radiadores desplegados soltando el calor, sobre la línea del amanecer) renderizado SIN rótulos a 1080 × 1920:
    LABINIT='window.SIN_ROTULOS=1' FPS=60 PR=1 node projects/nvidia_espacio/web/capture.mjs projects/nvidia_espacio/out/portada_base T
(desde la raíz; deja out/portada_base/f%05d.jpg). Encima, el gancho en Impact (la letra de los subtítulos; RECETA: «portada con la frase del
gancho en grande»): «UN SUPERORDENADOR DE IA…» en blanco y «¡PARA EL ESPACIO!» en amarillo (el color de las palabras clave).
    python3 portada.py [T]              (T por defecto 30,2 s: el satélite real; con 29,0, la vista térmica)"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y = 1080, 1920, 80
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
T = float(ARGS[0]) if ARGS else 30.2
FRAME = os.path.join(ROOT, "out", "portada_base", "f%05d.jpg" % round(T * 60))
# (texto, color, centro en y, escala): arriba, sobre el negro del espacio (el satélite queda en el centro)
LINES = [("UN SUPERORDENADOR DE IA…", (245, 245, 245), 215, 1.0), ("¡PARA EL ESPACIO!", (255, 213, 74), 370, 1.35)]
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
