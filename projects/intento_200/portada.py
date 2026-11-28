"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «Intento 200».
Base: el intento 200 en el aire sobre la escalera, con la tabla dando la vuelta y el sol del amanecer detrás (sin el contador del vídeo);
encima, «INTENTO» pequeño y «200» enorme en la misma letra monoespaciada, dentro del centro 4:5 (lo que enseña la cuadrícula de Instagram).
    python3 portada.py --render      (saca out/cover/cover3d.png y compone)
    python3 portada.py               (solo compone)"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "SpaceMono-Bold.ttf")
W, H, MINI_Y = 1080, 1920, 285
T_COVER = 20.75                                   # en el aire, a cámara lenta (la tabla a media vuelta)
CAM = "2.75,1.15,-5.35,1.0,2.05,-1.8,44"          # desde el lado de los dedos, abajo; el sol detrás de él


def render():
    env = dict(os.environ, COVER="1", COVER_T=str(T_COVER), COVER_CAM=CAM, FPS="60", PR="1")
    subprocess.run(["node", "web/capture.mjs", "out/cover", "0"], cwd=ROOT, env=env, check=True)


def text(img, y0):
    d = ImageDraw.Draw(img); f1 = ImageFont.truetype(FONT, 46); f2 = ImageFont.truetype(FONT, 250)
    sh = Image.new("L", img.size, 0); ds = ImageDraw.Draw(sh)
    for dd, f, s, y, sp in ((ds, f1, "INTENTO", y0, 18), (ds, f2, "200", y0 + 150, 6)):
        w = sum(f.getlength(c) for c in s) + sp * (len(s) - 1); x = (W - w) / 2
        for c in s: dd.text((x, y), c, font=f, fill=190, anchor="lm"); x += f.getlength(c) + sp
    sh = sh.filter(ImageFilter.GaussianBlur(14)); img.paste(Image.new("RGB", img.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.55)))
    for f, s, y, sp, col in ((f1, "INTENTO", y0, 18, (246, 241, 232)), (f2, "200", y0 + 150, 6, (255, 214, 120))):
        w = sum(f.getlength(c) for c in s) + sp * (len(s) - 1); x = (W - w) / 2
        for c in s: d.text((x, y), c, font=f, fill=col, anchor="lm"); x += f.getlength(c) + sp


def main():
    base = Image.open(os.path.join(ROOT, "out", "cover", "cover3d.png")).convert("RGB").resize((W, H))
    img = base.copy(); text(img, 420); img.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    m = base.crop((0, MINI_Y, W, MINI_Y + 1350)); text(m, 420 - MINI_Y + 40); m.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg · miniatura → out/miniatura.jpg")


if __name__ == "__main__":
    if "--render" in sys.argv:
        render()
    main()
