"""«Asiento trasero» · portada (1080×1920) y miniatura (1080×1440, el recorte de la cuadrícula): el asiento de atrás en el espejo con el cinturón puesto y, casi transparente,
alguien con la cabeza baja (no mira: en la serie nunca se le ve la cara), con la luz roja del aviso.
    /opt/vis/bin/python portada.py [segundo] [fuerza del relámpago]"""
import os, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); import montar as M
from engine.fin_draw import font
O = os.path.join(M.RAIZ, 'out'); t = float(sys.argv[1]) if len(sys.argv) > 1 else 49.54; r = float(sys.argv[2]) if len(sys.argv) > 2 else .05
f = int(round(t * M.FPS)); M.rayo = lambda _: r
EX, EY, EF = -.030, .195, 50.
for k, v in dict(enx=EX, eny=EY, enf=EF, pulso=.62, rojo=1., verde=0.).items(): M.A[k][f:f + 2] = v          # la cabeza arriba, el cinturón cruzado y sitio abajo para el título
# ella, a su tamaño de verdad y en su sitio (en el vídeo solo sale en el espejo pequeño): dibujo con el hueco de la correa
import math
n = 'espejo/01472'; d_, v_ = M.dibujo(n), M.vista('dentro'); a = d_.a; y0 = int(np.nonzero(a.max(1) > .3 * a.max())[0][0]); hx = float(np.average(np.arange(d_.w), weights=a[y0:y0 + d_.h // 12].sum(0))); e = v_.W / d_.W; kp = math.tan(math.radians(EF) / 2) / math.tan(math.radians(M.FOV_P) / 2)
M.ESP_X, M.ESP_Y = ((v_.W / 2 - (d_.x0 + hx) * e) / v_.k - EX) / kp, ((v_.H / 2 - (d_.y1 + y0) * e) / v_.k - EY) / kp; M.ESPEJO = [(n, f - 9, f - 6, f + 6, f + 9, float(os.environ.get('VE', .92)), 1.75 / kp)]; M.LUZ_ESP = float(os.environ.get('LUZ', .17))
im = Image.fromarray(M.foto(f)[..., ::-1]).convert('RGB')
g = np.ones((1920, 1080, 1), np.float32); y = np.arange(1920)[:, None, None]; g *= 1 - .10 * np.clip((300 - y) / 300, 0, 1) - .62 * np.clip((y - 1020) / 330, 0, 1); q = np.asarray(im, np.float32) / 255; q = 1 - (1 - q) ** 1.32; q = q.mean(2, keepdims=True) + (q - q.mean(2, keepdims=True)) * 1.12; im = Image.fromarray((q * 255 * g).clip(0, 255).astype(np.uint8))


def linea(im, y, s, tam, caja=False):
    F = font('impact', tam); d = ImageDraw.Draw(im); w = d.textlength(s, font=F); x = (1080 - w) / 2; a, b = F.getbbox(s, anchor='lm')[1::2]
    if caja:
        k = Image.new('L', im.size, 0); ImageDraw.Draw(k).rounded_rectangle([x - 34, y + a - 26, x + w + 34, y + b + 26], 16, fill=255); im.paste((0, 0, 0), mask=k.filter(ImageFilter.GaussianBlur(22)).point(lambda v: int(v * .7))); im.paste((206, 20, 18), mask=k)
    ImageDraw.Draw(im).text((x, y), s, font=F, fill=(255, 255, 255), anchor='lm', stroke_width=0 if caja else 10, stroke_fill=(0, 0, 0))


linea(im, 1236, 'VAS SOLO EN EL COCHE.', 110); linea(im, 1392, 'TU COCHE DICE QUE NO', 108, True); linea(im, 1556, 'CAPÍTULO 1', 84)
im.save(os.path.join(O, 'portada_1.jpg'), quality=94); im.crop((0, 240, 1080, 1680)).save(os.path.join(O, 'miniatura_1.jpg'), quality=94); print('portada_1.jpg, miniatura_1.jpg')
