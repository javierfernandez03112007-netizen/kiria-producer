"""Portada (1080×1920) y miniatura del perfil (3:4): la matrícula «21 AÑOS» recién estampada, al rojo, y la frase del gancho arriba y abajo.  /opt/vis/bin/python portada.py [fotograma 13]"""
import os, sys; import cv2, numpy as np; from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = os.path.dirname(os.path.abspath(__file__)); f = int(sys.argv[1]) if len(sys.argv) > 1 else 13; sys.argv = sys.argv[:1]; sys.path[:0] = [os.path.join(R, '../..'), R]; import compose_dgt as c
y = c.acaba(c.escena(f), f, con_subs=False)[..., ::-1].astype(np.float32) / 255; h, w = y.shape[:2]; v = np.linspace(0, 1, h)[:, None, None]
if f == 13:                                  # una chispa que se apaga justo en este fotograma y parecía una mancha: se tapa con lo de alrededor
    m = np.zeros((h, w), np.uint8); cv2.ellipse(m, (906, 1706), (40, 38), 0, 0, 360, 255, -1); z = cv2.inpaint((y * 255).astype(np.uint8), m, 9, cv2.INPAINT_TELEA).astype(np.float32) / 255; z = cv2.GaussianBlur(z, (0, 0), 9); k = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 6)[..., None]
    y = y * (1 - k) + (z + np.random.default_rng(1).normal(0, .010, (h, w, 1)).astype(np.float32)) * k
y = y * (1 - .50 * np.clip((.40 - v) / .22, 0, 1)) * (1 - .55 * np.clip((v - .66) / .14, 0, 1)); im = Image.fromarray((np.clip(y, 0, 1) * 255).astype(np.uint8)).convert('RGBA')          # arriba y abajo más oscuro: el texto manda
F = lambda s: ImageFont.truetype(os.path.join(R, '../../engine/fonts/impact.ttf'), s)
def rotulo(t, x, cy, ancho, col, borde=13):
    s = 60
    while ImageDraw.Draw(im).textlength(t, font=F(s + 2)) < ancho: s += 2
    k = F(s); q = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(q); z = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(z).text((x + 6, cy + 12), t, font=k, fill=(0, 0, 0, 210), anchor='mm', stroke_width=borde); im.alpha_composite(z.filter(ImageFilter.GaussianBlur(14))); d.text((x, cy), t, font=k, fill=col, anchor='mm', stroke_width=borde, stroke_fill=(0, 0, 0, 255)); im.alpha_composite(q); print(t, 'cuerpo', s)
O, B = (255, 196, 77, 255), (255, 255, 255, 255)
rotulo('DETENIDO POR', 540, 388, 620, B); rotulo('HACKEAR LA DGT', 540, 560, 900, O); rotulo('SU ERROR…', 540, 1368, 520, B); rotulo('TÚ HARÍAS LO MISMO', 540, 1530, 900, O)          # la miniatura del perfil recorta 240 px arriba y abajo
im = im.convert('RGB'); im.save(R + '/out/portada.jpg', quality=95); im.crop((0, 240, 1080, 1680)).save(R + '/out/miniatura.jpg', quality=95); print('portada y miniatura')
