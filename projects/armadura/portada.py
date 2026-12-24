"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de la armadura. Base: el retrato con las piezas del casco alrededor de la cara (out/ia/c6_k.png), el momento
justo antes de cerrarse. Texto en Impact (RECETA: frase del gancho en grande) sobre el pecho rojo, sin tapar la cara.
    python3 portada.py"""
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, '..', '..', 'engine', 'fonts', 'impact.ttf')
W, H, MINI_Y = 1080, 1920, 285
WH, GO = (245, 245, 245), (255, 213, 74)
LINES = [('LA ARMADURA', WH, 1330, 1.0), ('SE PONE SOLA', GO, 1490, 1.12)]
ANCHO = 900


def text(img, lines, dy=0):
    s = 190
    while max(ImageFont.truetype(FONT, round(s * k)).getlength(t) for t, _, _, k in lines) > ANCHO:
        s -= 2
    sh = Image.new('L', img.size, 0)
    ds, d = ImageDraw.Draw(sh), ImageDraw.Draw(img)
    for t, _, y, k in lines:
        ds.text((W / 2, y + dy + 10), t, font=ImageFont.truetype(FONT, round(s * k)), fill=230, anchor='mm', stroke_width=12)
    sh = sh.filter(ImageFilter.GaussianBlur(20))
    img.paste(Image.new('RGB', img.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.7)))
    for t, c, y, k in lines:
        d.text((W / 2, y + dy), t, font=ImageFont.truetype(FONT, round(s * k)), fill=c, anchor='mm', stroke_width=9, stroke_fill=(0, 0, 0))
    return s


def main():
    im = Image.open(os.path.join(ROOT, 'out', 'ia', 'c6_k.png')).convert('RGB')
    e = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * e), round(im.height * e)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    base = im.crop((x, y, x + W, y + H))
    a = base.copy()
    s = text(a, LINES)
    a.save(os.path.join(ROOT, 'out', 'portada.jpg'), quality=95)
    b = base.crop((0, 120, W, 1470))
    text(b, LINES, -285)
    b.save(os.path.join(ROOT, 'out', 'miniatura.jpg'), quality=95)
    print('letra', s)


if __name__ == '__main__':
    main()
