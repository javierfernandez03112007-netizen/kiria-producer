"""Portada (1080×1920) y miniatura 4:5 (1080×1350) del anuncio de la almohada. Base: el fotograma 366 del render (plano D, la
almohada entera en tres cuartos con la luz de la ventana; nada cortado por los lados). Texto con la letra del anuncio (Inter, como los
subtítulos): arriba la frase del gancho de la voz con «DOBLADO» en el azul de las palabras clave; abajo el producto, como en la tarjeta
final. Sin marca ni logo hasta que los dé el cliente (final.json: si trae «marca», va encima del producto).
    python3 portada.py        → out/portada.jpg y out/miniatura.jpg"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(ROOT, "..", "..", "engine", "fonts")
BASE = os.path.join(ROOT, "out", "frames", "f00366.jpg")
W, H = 1080, 1920
AZ, WH, LEMA = (142, 216, 255), (255, 255, 255), (232, 246, 255)
GANCHO = [[("¿TU CUELLO PASA", WH)], [("LA NOCHE ", WH), ("DOBLADO?", AZ)]]
FINAL = dict(marca="", producto="ALMOHADA CERVICAL", lema="con forma de mariposa")
if os.path.exists(os.path.join(ROOT, "final.json")):
    FINAL.update({k: v for k, v in json.load(open(os.path.join(ROOT, "final.json"))).items() if k in FINAL})
ANCHO = 940                                        # ninguna línea más ancha que esto


def fuente(peso, s):
    return ImageFont.truetype(os.path.join(FONTS, "Inter-%s.otf" % peso), s)


def ancho(segs, f):
    return sum(f.getlength(t) for t, _ in segs)


def degradado(img, y0, y1, a0, a1):
    """Oscurece suavemente la franja y0–y1 (alfa de a0 a a1) para que el texto se lea sobre la pared clara."""
    a = np.zeros((H if img.height == H else img.height, 1), np.float32)
    y0, y1 = max(0, y0), min(img.height, y1)
    a[y0:y1, 0] = np.linspace(a0, a1, y1 - y0)
    m = Image.fromarray((np.repeat(a, img.width, 1) * 255).astype(np.uint8), "L")
    img.paste(Image.new("RGB", img.size, (12, 14, 18)), (0, 0), m)


def escribir(img, lineas):
    """lineas: (segmentos, peso, tamaño, centro y). Sombra difusa debajo y borde fino oscuro, como los subtítulos."""
    sh = Image.new("L", img.size, 0)
    ds, d = ImageDraw.Draw(sh), ImageDraw.Draw(img)
    for segs, peso, s, y in lineas:
        f = fuente(peso, s)
        x = (img.width - ancho(segs, f)) / 2
        for t, _ in segs:
            ds.text((x, y + 8), t, font=f, fill=200, anchor="lm", stroke_width=8)
            x += f.getlength(t)
    img.paste(Image.new("RGB", img.size, (0, 0, 0)), (0, 0), sh.filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * 0.5)))
    for segs, peso, s, y in lineas:
        f = fuente(peso, s)
        x = (img.width - ancho(segs, f)) / 2
        for t, col in segs:
            d.text((x, y), t, font=f, fill=col, anchor="lm", stroke_width=max(2, s // 22), stroke_fill=(20, 24, 30))
            x += f.getlength(t)


def tam_gancho():
    s = 140
    while s > 50 and max(ancho(l, fuente("Black", s)) for l in GANCHO) > ANCHO:
        s -= 2
    return s


def lineas(y_gancho, y_producto):
    s = tam_gancho()
    out = [(l, "Black", s, y_gancho + i * round(s * 1.16)) for i, l in enumerate(GANCHO)]
    y = y_producto
    if FINAL["marca"]:
        out.append(([(FINAL["marca"].upper(), WH)], "Black", 58, y - 92))
    out.append(([(FINAL["producto"], WH)], "Black", 78, y))
    out.append(([(FINAL["lema"], LEMA)], "Medium", 48, y + 80))
    return out, s


def main():
    base = Image.open(BASE).convert("RGB").resize((W, H), Image.LANCZOS)
    a = base.copy()
    degradado(a, 0, 760, 0.42, 0.0)
    degradado(a, 1220, 1700, 0.0, 0.40)
    degradado(a, 1700, H, 0.40, 0.40)
    la, s = lineas(360, 1420)
    escribir(a, la)
    a.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    Y0 = 260                                       # recorte 4:5: la almohada queda en ≈ 400–900 px
    b = base.crop((0, Y0, W, Y0 + 1350))
    degradado(b, 0, 520, 0.42, 0.0)
    degradado(b, 960, 1350, 0.0, 0.42)
    lb, _ = lineas(130, 1060)
    escribir(b, lb)
    b.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg · miniatura → out/miniatura.jpg (gancho a %d px)" % s)


if __name__ == "__main__":
    main()
