"""«Asiento trasero 2 · El túnel» · portada (1080×1920) y miniatura (1080×1440, el recorte de la cuadrícula): el cristal de atrás, empañado por dentro, con las dos huellas, a la luz de una lámpara del túnel.
    /opt/vis/bin/python portada2A.py      (LUZ, FASE, FOV, MIRA="y,z" para probar)"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import montar2A as Q
from linea2A import hacia
M = Q.M; D = Q.D; sys.path.insert(0, os.path.join(Q.RAIZ, '..', '..'))
from engine.fin_draw import font
e_ = lambda k, v: float(os.environ.get(k, v))
f = int(D['pie2'] * Q.FPS) + 26; y, z = (float(v) for v in os.environ.get('MIRA', '.735,1.150').split(',')); g, c = hacia((-.69, y, z))
lam = min(Q.LAMP, key=lambda s: abs(s - D['s'][f]))
for k, v in dict(eg=g, ec=c, ef=e_('FOV', 41.), portal=1., s=lam + e_('FASE', .9), parp=1., borroso=0., foco=0.).items(): M.A[k][f:f + 2] = v
im, info = M.componer(f); im = Image.fromarray((M.acabado(im * e_('LUZ', .92), f, info) * 255).clip(0, 255).astype(np.uint8)).convert('RGB')
y = np.arange(1920)[:, None, None]; g = (1 - .15 * np.clip((300 - y) / 300, 0, 1)) * (1 - .66 * np.clip((y - 1120) / 300, 0, 1)); q = np.asarray(im, np.float32) / 255; q = 1 - (1 - q) ** 1.12; q = q.mean(2, keepdims=True) + (q - q.mean(2, keepdims=True)) * 1.10; im = Image.fromarray((q * 255 * g).clip(0, 255).astype(np.uint8))


def linea(im, y, s, tam, caja=False):
    F = font('impact', tam); d = ImageDraw.Draw(im); w = d.textlength(s, font=F); x = (1080 - w) / 2; a, b = F.getbbox(s, anchor='lm')[1::2]
    if caja:
        k = Image.new('L', im.size, 0); ImageDraw.Draw(k).rounded_rectangle([x - 34, y + a - 26, x + w + 34, y + b + 26], 16, fill=255); im.paste((0, 0, 0), mask=k.filter(ImageFilter.GaussianBlur(22)).point(lambda v: int(v * .7))); im.paste((206, 20, 18), mask=k)
    ImageDraw.Draw(im).text((x, y), s, font=F, fill=(255, 255, 255), anchor='lm', stroke_width=0 if caja else 10, stroke_fill=(0, 0, 0))


O = os.path.join(Q.RAIZ, 'out') if '--prueba' not in sys.argv else os.path.join(M.SAL, 'fotos')
linea(im, 1236, 'VAS SOLO EN EL COCHE.', 110); linea(im, 1392, 'ESTÁN POR DENTRO', 122, True); linea(im, 1556, 'CAPÍTULO 2', 84)
im.save(os.path.join(O, 'portada_2A.jpg'), quality=94); im.crop((0, 240, 1080, 1680)).save(os.path.join(O, 'miniatura_2A.jpg'), quality=94); print('portada_2A.jpg, miniatura_2A.jpg')
