"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «¿Y si tu dinero caducara?».
Base: el muñeco blanco en el negro con el billete de Wörgl en las manos (segundo 1 del vídeo), con la cámara algo más atrás para que el
muñeco y el billete quepan enteros en el centro 4:5 (lo que enseña la cuadrícula de Instagram) y quede negro arriba para la frase.
Encima, la frase del gancho en Impact (la letra de los subtítulos): «¿Y SI TU DINERO» en blanco y «CADUCARA?» en rojo.
    python3 portada.py --render      (saca out/cover/cover3d.png y compone)
    python3 portada.py               (solo compone)"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y = 1080, 1920, 285
T_COVER = 1.0
CAM = "-9.32,1.72,2.72,-9.95,1.59,0.15,34"        # de frente y algo a la derecha, a 2,65 m: muñeco y billete enteros
LINES = [("¿Y SI TU DINERO", 124, (245, 245, 245), 451), ("CADUCARA?", 178, (255, 90, 78), 612)]


def render():
    env = dict(os.environ, COVER="1", COVER_T=str(T_COVER), COVER_CAM=CAM, FPS="60", PR="1",
               EVAL="dofAt = (t, st) => ({ focus: 2.65, scale: 0.06 * 2.65 });")   # enfocado a la distancia de esta cámara
    subprocess.run(["node", "web/capture.mjs", "out/cover", "0"], cwd=ROOT, env=env, check=True)


def text(img, dy):
    sh = Image.new("L", img.size, 0); ds = ImageDraw.Draw(sh); d = ImageDraw.Draw(img)
    for s, size, col, y in LINES:
        f = ImageFont.truetype(FONT, size); ds.text((W / 2, y + dy + 10), s, font=f, fill=220, anchor="mm", stroke_width=10)
    sh = sh.filter(ImageFilter.GaussianBlur(18)); img.paste(Image.new("RGB", img.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.7)))
    for s, size, col, y in LINES:
        f = ImageFont.truetype(FONT, size); d.text((W / 2, y + dy), s, font=f, fill=col, anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0))


def main():
    base = Image.open(os.path.join(ROOT, "out", "cover", "cover3d.png")).convert("RGB").resize((W, H))
    img = base.copy(); text(img, 0); img.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    m = base.crop((0, MINI_Y, W, MINI_Y + 1350)); text(m, -MINI_Y + 30); m.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg · miniatura → out/miniatura.jpg")


if __name__ == "__main__":
    if "--render" in sys.argv:
        render()
    main()
