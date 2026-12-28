"""Dibujos de la escena de los 6.000 móviles: el móvil por dentro (textura), el número 6,000 en una cuadrícula de 100 × 60 móviles y los años en las luces de los armarios (60 × 36)."""
import os, numpy as np; from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = os.path.dirname(os.path.abspath(__file__)); T = os.path.join(R, 'out/tex'); IMP = os.path.join(R, '../../engine/fonts/impact.ttf')
W, H = 256, 540; im = Image.new('RGB', (W, H), (4, 92, 102)); d = ImageDraw.Draw(im); d.rounded_rectangle((9, 9, W - 10, H - 10), 24, (20, 22, 26)); p = Image.open(T + '/placa.png').convert('RGB'); q = p.resize((226, 172), Image.LANCZOS); m = Image.new('L', q.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 225, 171), 10, 255); im.paste(q, (15, 16), m)
b = Image.open(T + '/bateria.png').convert('RGB').resize((196, 246), Image.LANCZOS); im.paste(b, (30, 200)); q2 = p.crop((0, 1400, 3864, 2300)).resize((226, 58), Image.LANCZOS); im.paste(q2, (15, 462)); d.rounded_rectangle((60, 196, 82, 470), 6, (190, 120, 40)); d.rounded_rectangle((120, 92, 166, 144), 4, (255, 196, 60)); d.rounded_rectangle((124, 96, 162, 140), 3, (30, 26, 14)); im.save(T + '/dentro.png')
def texto(s, w, h, alto, ancho=None, esp=0):
    """Texto en una cuadrícula pequeña: cada casilla vale 0 o 1."""
    k = 24; f = ImageFont.truetype(IMP, alto * k); x = Image.new('L', (4000, alto * k * 2), 0); D = ImageDraw.Draw(x); c = 200
    for l in s: D.text((c, alto * k * .3), l, 255, f); c += D.textlength(l, f) + esp * k
    x = x.crop(x.getbbox()); x = x.resize(((ancho or round(x.width / k)) * k, alto * k), Image.LANCZOS); y = Image.new('L', (w * k, h * k), 0); y.paste(x, ((w * k - x.width) // 2, (h * k - x.height) // 2)); a = np.asarray(y.resize((w, h), Image.BOX)).astype(float) / 255; return (a > .5).astype(np.float32)
A = {'seis_mil': texto('6,000', 100, 60, 27, 92, 1.0), **{f'led_{a}': texto(str(a), 60, 36, 31, 57, 1.) for a in (2026, 2027, 2028)}}; np.savez(T + '/centro.npz', **A)
def ver(a, k): return Image.fromarray((np.kron(a, np.ones((k, k))) * 255).astype(np.uint8))
L = [ver(A['seis_mil'], 8), *[ver(A[f'led_{a}'], 12) for a in (2026, 2027, 2028)]]; w = max(i.width for i in L) + 300; v = Image.new('RGB', (w, sum(i.height + 10 for i in L)), (40, 40, 60)); y = 0
for i in L: v.paste(i, (0, y)); y += i.height + 10
v.paste(im, (w - 270, 10)); v.save(T + '/centro_ver.png')
