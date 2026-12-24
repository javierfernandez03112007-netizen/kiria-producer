"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de la armadura: las piezas del casco alrededor de la cara, justo antes de cerrarse. Texto en Impact (RECETA: frase del gancho en grande)
sobre el pecho rojo, sin tapar la cara.
    python3 portada.py          versión 2 (out/ia/d9_v.png, con chispas)  →  out/portada2.jpg y out/miniatura2.jpg
    python3 portada.py 1        versión 1 (out/ia/c6_k.png)               →  out/portada.jpg y out/miniatura.jpg"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, '..', '..', 'engine', 'fonts', 'impact.ttf')
W, H, MINI_Y = 1080, 1920, 285
WH, GO = (245, 245, 245), (255, 213, 74)
ANCHO = 900
# foto, aumento, centro (x, y de la foto, 0–1), línea 1 (y), línea 2 (y), en la 4:5: desde qué altura se recorta y cuánto sube la frase, sufijo
VERSION = {'1': ('c6_k.png', 1.0, .5, .5, 1330, 1490, 120, -285, ''), '2': ('d9_v.png', 1.10, .513, .452, 1400, 1560, 205, -315, '2')}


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


def main(v='2'):
    foto, z, cx, cy, y1, y2, corte, dy, suf = VERSION[v]
    lineas = [('LA ARMADURA', WH, y1, 1.0), ('SE PONE SOLA', GO, y2, 1.12)]
    im = Image.open(os.path.join(ROOT, 'out', 'ia', foto)).convert('RGB')
    e = max(W / im.width, H / im.height) * z
    im = im.resize((round(im.width * e), round(im.height * e)), Image.LANCZOS)
    x, y = min(im.width - W, max(0, round(im.width * cx - W / 2))), min(im.height - H, max(0, round(im.height * cy - H / 2)))
    base = im.crop((x, y, x + W, y + H))
    a = base.copy()
    s = text(a, lineas)
    a.save(os.path.join(ROOT, 'out', 'portada%s.jpg' % suf), quality=95)
    b = base.crop((0, corte, W, corte + 1350))
    text(b, lineas, dy)
    b.save(os.path.join(ROOT, 'out', 'miniatura%s.jpg' % suf), quality=95)
    print('letra', s)


if __name__ == '__main__':
    main(*sys.argv[1:2])
