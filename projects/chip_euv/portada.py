"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «Así funciona: el chip».
Base: la máquina en su sala con el letrero de neón «350.000.000 €» encima y la ventanilla encendida (segundo 4,3 del vídeo, con la cámara algo más
atrás para que quepan el letrero y la ventanilla en el centro 4:5, que es lo que enseña la cuadrícula de Instagram).
Encima, el gancho en Impact (la letra de los subtítulos): «ESTA MÁQUINA» / «CUESTA» en blanco, y el letrero de la imagen completa la frase.
    python3 portada.py --render      (saca out/cover/cover3d.png y compone)
    python3 portada.py               (solo compone)"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y = 1080, 1920, 285
T_COVER = 4.3
CAM = "0.4,-48.1,7.4,-0.95,-47.25,0.8,40"        # de frente y algo a la izquierda: letrero entero y ventanilla
LINES = [("ESTA MÁQUINA", 132, (245, 245, 245), 445), ("CUESTA", 132, (245, 245, 245), 585)]     # encima del letrero (que empieza en y ≈ 680)


def render():
    env = dict(os.environ, COVER="1", COVER_T=str(T_COVER), COVER_CAM=CAM, FPS="60", PR="1")
    subprocess.run(["node", "web/capture.mjs", "out/cover", "0"], cwd=ROOT, env=env, check=True)


def text(img, dy):
    sh = Image.new("L", img.size, 0); ds = ImageDraw.Draw(sh); d = ImageDraw.Draw(img)
    for s, size, col, y in LINES:
        f = ImageFont.truetype(FONT, size); ds.text((W / 2, y + dy + 10), s, font=f, fill=220, anchor="mm", stroke_width=10)
    sh = sh.filter(ImageFilter.GaussianBlur(18)); img.paste(Image.new("RGB", img.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.75)))
    for s, size, col, y in LINES:
        f = ImageFont.truetype(FONT, size); d.text((W / 2, y + dy), s, font=f, fill=col, anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0))


def main():
    base = Image.open(os.path.join(ROOT, "out", "cover", "cover3d.png")).convert("RGB").resize((W, H))
    img = base.copy(); text(img, 0); img.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    m = base.crop((0, MINI_Y, W, MINI_Y + 1350)); text(m, -MINI_Y); m.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg · miniatura → out/miniatura.jpg")


if __name__ == "__main__":
    if "--render" in sys.argv:
        render()
    main()
