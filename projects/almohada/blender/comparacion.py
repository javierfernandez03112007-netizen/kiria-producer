"""Compone la comparación para el visto bueno: foto del cliente | render 3D con las mismas etiquetas encima, y una mezcla al 50 %.
uso: python comparacion.py foto_cliente.jpg mascara_etiquetas.png render.png salida_prefijo
(la foto y la máscara son del cliente y no se guardan en el repositorio)"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

foto, masc, rend, pref = sys.argv[1:5]
F = Image.open(foto).convert('RGB')
R = Image.open(rend).convert('RGB').resize(F.size, Image.LANCZOS)
M = Image.open(masc).convert('L').filter(ImageFilter.GaussianBlur(1.2))
# render con las etiquetas de la tarjeta original encima (las etiquetas salen de la foto, la almohada del render)
Rl = Image.composite(F, R, M)
caja = (0, 120, F.width, 1150)
a, b = F.crop(caja), Rl.crop(caja)
W, H = a.size
fuente = None
for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf'):
    try:
        fuente = ImageFont.truetype(f, 34); break
    except OSError:
        pass
lado = Image.new('RGB', (W * 2 + 24, H + 70), (245, 245, 247))
lado.paste(a, (0, 70)); lado.paste(b, (W + 24, 70))
d = ImageDraw.Draw(lado)
d.text((20, 16), 'Foto del cliente', fill=(20, 24, 40), font=fuente)
d.text((W + 44, 16), 'Nuestra almohada en 3D (render)', fill=(20, 24, 40), font=fuente)
lado.save(pref + '_lado.jpg', quality=92)
mez = Image.blend(F.crop(caja), R.crop(caja), 0.5)
mez.save(pref + '_mezcla.jpg', quality=92)
print('ok', pref)
