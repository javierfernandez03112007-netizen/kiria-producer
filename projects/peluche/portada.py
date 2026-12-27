"""Portada (1080×1920) y miniatura del perfil (3:4): el panda con cuchillos en los ojos + la frase del gancho.  /opt/vis/bin/python portada.py CRUDO.png"""
import os, sys; import cv2, numpy as np; from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../..')]
from engine.revelado import abre, resplandor, destello, agx, vineta, amplia, grano
W, H = 1080, 1920; x = abre(sys.argv[1])[0]; e = x.shape[1] / 1080; b = int(95 * e); x = np.concatenate([np.repeat(x[:1], b, 0), x[:-b]]); y = agx(vineta(destello(resplandor(x, .13, escala=e), .05, escala=e), .45), 1.15, sat=1.28); y = grano(amplia(y, W, H, .45), .010, 1)
Y, X = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]; y = y * (1 - .62 * np.clip((.40 - Y) / .30, 0, 1) ** 1.1)[..., None]; im = Image.fromarray((np.clip(y, 0, 1) * 255).astype(np.uint8)).convert('RGBA'); F = lambda s: ImageFont.truetype(os.path.join(R, '../../engine/fonts/impact.ttf'), s)
def rotulo(t, cy, tam, col, borde=14):
    f = F(tam); c = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(c); w = d.textlength(t, font=f)
    while w > W - 110: tam -= 2; f = F(tam); w = d.textlength(t, font=f)
    s = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(s).text((W / 2 + 6, cy + 12), t, font=f, fill=(0, 0, 0, 210), anchor='mm', stroke_width=borde); im.alpha_composite(s.filter(ImageFilter.GaussianBlur(14))); d.text((W / 2, cy), t, font=f, fill=col, anchor='mm', stroke_width=borde, stroke_fill=(0, 0, 0, 255)); im.alpha_composite(c); return tam
O = (255, 190, 60, 255); rotulo('“KNIVES ARE', 325, 158, O, 12); rotulo('COMMONLY', 483, 158, O, 12); rotulo('STORED IN…”', 641, 158, O, 12)          # la cita, tal cual: no quitar palabras de lo que va entre comillas
rotulo('SAID A TOY FOR 3-YEAR-OLDS', 768, 84, (255, 255, 255, 255), 10)
os.makedirs(R + '/out', exist_ok=True); im = im.convert('RGB'); im.save(R + '/out/portada.jpg', quality=95); im.crop((0, 240, 1080, 1680)).save(R + '/out/miniatura.jpg', quality=95); print('portada y miniatura')
