"""«Asiento trasero 2» · portada (1080×1920) y miniatura (1080×1440, el recorte de la cuadrícula): la ventanilla mojada de atrás, recién cerrada, y alguien sentado donde no hay nadie (sin cara: el pelo la tapa).
    /opt/vis/bin/python portada2.py [fuerza de la luz naranja 0–1]"""
import json, os, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import montar2 as Q
M = Q.M; sys.path.insert(0, os.path.join(Q.RAIZ, '..', '..'))
from engine.fin_draw import font
am = float(sys.argv[1]) if len(sys.argv) > 1 else .42
if not os.path.exists(os.path.join(Q.O, 'vistas', 'portada', 'cam.json')): sys.exit('falta la vista «portada» (blender/cap2.py vista portada)')
p = next(q for q in Q.PL if q['n'] == 'cerrar'); f = p['i0'] + 23
for k, v in dict(amb=am, techo=1., p_td=0., focof=0., parp=1., borroso=0.).items(): M.A[k][f:f + 2] = v
v = Q.quieta('portada'); ojo, B, fov = v.o, v.B, v.c['fov']; w = Q.luces(f); w['techo'] *= 1.15
L = cv2.resize(np.sqrt(v.luz(w).clip(0)), (Q.W, Q.H), interpolation=cv2.INTER_CUBIC).clip(0) ** 2; z = cv2.resize(v.zs, (Q.W, Q.H), interpolation=cv2.INTER_NEAREST)
# ella, algo más oscura que en el vídeo (allí dura medio segundo y tiene que leerse al vuelo): pelo negro, canto pálido
t = M.dibujo('c2_luneta'); D_ = t.pintar(dict(pantalla=np.array([1.4, 1.2, .95]), cuadro=np.array([.9, .8, .6]), fuera=np.array([1.2, 1., .75]), cielo=np.zeros(3), piloto=np.array([.10, .02, .01]))); n = np.percentile(D_[..., :3].max(-1)[D_[..., 3] > .5], 97) + 1e-6; k0, k1 = float(os.environ.get('TINTA', .85)), float(os.environ.get('HALO', .48))
Q._er['lu'] = np.dstack([D_[..., :3] / n * .10, D_[..., 3] * .97]).astype(np.float32) * k0 + M.espectro(D_, t.W / 1000, 1., (.55, 1.0), .30) * k1
im = Q.sentada(f, L, z, ojo, B, fov, w, p['i0']); im = Q.bruma(f, im, z, ojo, B, fov, w)
im = Image.fromarray((M.acabado(im * float(os.environ.get('EXPO', 1.7)), f, dict(fov=fov)) * 255).clip(0, 255).astype(np.uint8)).convert('RGB')
y = np.arange(1920)[:, None, None]; g = (1 - .10 * np.clip((300 - y) / 300, 0, 1)) * (1 - .62 * np.clip((y - 1050) / 330, 0, 1)); q = np.asarray(im, np.float32) / 255; q = 1 - (1 - q) ** 1.20; q = q.mean(2, keepdims=True) + (q - q.mean(2, keepdims=True)) * 1.10; im = Image.fromarray((q * 255 * g).clip(0, 255).astype(np.uint8))


def linea(im, y, s, tam, caja=False):
    F = font('impact', tam); d = ImageDraw.Draw(im); w = d.textlength(s, font=F); x = (1080 - w) / 2; a, b = F.getbbox(s, anchor='lm')[1::2]
    if caja:
        k = Image.new('L', im.size, 0); ImageDraw.Draw(k).rounded_rectangle([x - 34, y + a - 26, x + w + 34, y + b + 26], 16, fill=255); im.paste((0, 0, 0), mask=k.filter(ImageFilter.GaussianBlur(22)).point(lambda v: int(v * .7))); im.paste((206, 20, 18), mask=k)
    ImageDraw.Draw(im).text((x, y), s, font=F, fill=(255, 255, 255), anchor='lm', stroke_width=0 if caja else 10, stroke_fill=(0, 0, 0))


O = os.path.join(Q.RAIZ, 'out')
linea(im, 1236, 'TE HAS BAJADO SOLO.', 114); linea(im, 1392, 'TU COCHE VE A DOS', 118, True); linea(im, 1556, 'CAPÍTULO 2', 84)
im.save(os.path.join(O, 'portada_2.jpg'), quality=94); im.crop((0, 240, 1080, 1680)).save(os.path.join(O, 'miniatura_2.jpg'), quality=94); print('portada_2.jpg, miniatura_2.jpg')
