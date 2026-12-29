"""Portada (1080×1920) y miniatura del perfil (3:4): el auricular abierto en diagonal y la frase del gancho en los dos huecos.  /opt/vis/bin/python portada.py CRUDO.png"""
import os, sys; import cv2, numpy as np; from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../..'), R]
from engine.revelado import abre, resplandor, agx, amplia, grano
from compose_auricular import EXPO, CONTRASTE, SAT, CURVA
W, H = 1080, 1920; x = abre(sys.argv[1])[0]; e = x.shape[1] / 1080; y = np.interp(np.clip(agx(resplandor(x, .06, escala=e), EXPO + .05, CONTRASTE, SAT), 0, 1), np.linspace(0, 1, 4097), CURVA).astype(np.float32); y = grano(amplia(y, W, H, .45), .008, 1)
im = Image.fromarray((np.clip(y, 0, 1) * 255).astype(np.uint8)).convert('RGBA'); F = lambda s: ImageFont.truetype(os.path.join(R, '../../engine/fonts/impact.ttf'), s)
def rotulo(t, x, cy, tam, col, lado='lm', borde=13):
    f = F(tam); c = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(c); s = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(s).text((x + 6, cy + 12), t, font=f, fill=(0, 0, 0, 200), anchor=lado, stroke_width=borde); im.alpha_composite(s.filter(ImageFilter.GaussianBlur(14))); d.text((x, cy), t, font=f, fill=col, anchor=lado, stroke_width=borde, stroke_fill=(0, 0, 0, 255)); im.alpha_composite(c); print(t, round(d.textlength(t, font=f)))
O, B = (255, 196, 77, 255), (255, 255, 255, 255)
rotulo('THE SILENCE', 56, 368, 140, B); rotulo('IN YOUR', 56, 512, 140, B); rotulo('EARBUDS', 56, 656, 140, B); rotulo('IS MADE', 1024, 1384, 156, O, 'rm'); rotulo('OF NOISE', 1024, 1542, 156, O, 'rm')          # la miniatura del perfil recorta 240 px arriba y abajo
im = im.convert('RGB'); im.save(R + '/out/portada.jpg', quality=95); im.crop((0, 240, 1080, 1680)).save(R + '/out/miniatura.jpg', quality=95); print('portada y miniatura')
