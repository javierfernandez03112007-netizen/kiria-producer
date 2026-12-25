"""«Asiento trasero» · portada (1080×1920) y miniatura (1080×1440, el recorte de la cuadrícula): Lucía en el espejo, recién abrochada, con la luz roja del aviso.
    /opt/vis/bin/python portada.py [segundo] [fuerza del relámpago]"""
import os, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); import montar as M
from engine.fin_draw import font
O = os.path.join(M.RAIZ, 'out'); t = float(sys.argv[1]) if len(sys.argv) > 1 else 49.54; r = float(sys.argv[2]) if len(sys.argv) > 2 else .05
f = int(round(t * M.FPS)); M.rayo = lambda _: r
for k, v in dict(enx=-.052, eny=.225, enf=37., pulso=.62, rojo=1., verde=0.).items(): M.A[k][f:f + 2] = v          # su cara arriba, el cinturón cruzado y sitio abajo para el título
im = Image.fromarray(M.foto(f)[..., ::-1]).convert('RGB')
g = np.ones((1920, 1080, 1), np.float32); y = np.arange(1920)[:, None, None]; g *= 1 - .10 * np.clip((300 - y) / 300, 0, 1) - .62 * np.clip((y - 1020) / 330, 0, 1); q = np.asarray(im, np.float32) / 255; q = 1 - (1 - q) ** 1.32; q = q.mean(2, keepdims=True) + (q - q.mean(2, keepdims=True)) * 1.12; im = Image.fromarray((q * 255 * g).clip(0, 255).astype(np.uint8))


def linea(im, y, s, tam, caja=False):
    F = font('impact', tam); d = ImageDraw.Draw(im); w = d.textlength(s, font=F); x = (1080 - w) / 2; a, b = F.getbbox(s, anchor='lm')[1::2]
    if caja:
        k = Image.new('L', im.size, 0); ImageDraw.Draw(k).rounded_rectangle([x - 34, y + a - 26, x + w + 34, y + b + 26], 16, fill=255); im.paste((0, 0, 0), mask=k.filter(ImageFilter.GaussianBlur(22)).point(lambda v: int(v * .7))); im.paste((206, 20, 18), mask=k)
    ImageDraw.Draw(im).text((x, y), s, font=F, fill=(255, 255, 255), anchor='lm', stroke_width=0 if caja else 10, stroke_fill=(0, 0, 0))


linea(im, 1236, 'VAS SOLO EN EL COCHE.', 110); linea(im, 1392, 'TU COCHE DICE QUE NO', 108, True); linea(im, 1556, 'CAPÍTULO 1 DE 5', 84)
im.save(os.path.join(O, 'portada_1.jpg'), quality=94); im.crop((0, 240, 1080, 1680)).save(os.path.join(O, 'miniatura_1.jpg'), quality=94); print('portada_1.jpg, miniatura_1.jpg')
