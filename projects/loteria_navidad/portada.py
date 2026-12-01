"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «Lotería de Navidad: ¿cuánto te devuelve de verdad tu décimo?».
Base: la montaña de décimos con nieve de décimos y el letrero de neón rojo «−1.416.550.000 € · GANANDO TODOS LOS PREMIOS» encima (como al final del
gancho), con la cámara mirando algo más arriba para que el letrero quede en el centro 4:5 (lo que enseña la cuadrícula de Instagram).
Encima, el gancho en Impact (la letra de los subtítulos): «SI COMPRAS TODOS» / «LOS DÉCIMOS…» en blanco, y el letrero de la imagen completa la frase.
    python3 portada.py --render      (saca out/cover/f00060.jpg con el laboratorio de la escena y compone)
    python3 portada.py               (solo compone)"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y = 1080, 1920, 285
LAB = ("window.LAB={seq:{1:{show:'ticket',cam:[0,2.45,8.6,0,3.85,-2.2,40],rig:[0,1.5,-2.2,3,'stage'],ticket:{hero:null,mountain:1,snow:1,gold:0.45,dim:0.15},"
       "count:['−1.416.550.000 €','#ff3b30','GANANDO TODOS LOS PREMIOS'],countAt:[0,3.66,3.0],countS:0.285}}};")
LINES = [("SI COMPRAS TODOS", 112, (245, 245, 245), 420), ("LOS DÉCIMOS…", 132, (245, 245, 245), 548)]     # encima del letrero


def render():
    env = dict(os.environ, LABINIT=LAB, FPS="60", PR="1")
    subprocess.run(["node", "web/capture.mjs", "out/cover", "1"], cwd=ROOT, env=env, check=True)


def text(img, dy):
    sh = Image.new("L", img.size, 0); ds = ImageDraw.Draw(sh); d = ImageDraw.Draw(img)
    for s, size, col, y in LINES:
        f = ImageFont.truetype(FONT, size); ds.text((W / 2, y + dy + 10), s, font=f, fill=220, anchor="mm", stroke_width=10)
    sh = sh.filter(ImageFilter.GaussianBlur(18)); img.paste(Image.new("RGB", img.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.75)))
    for s, size, col, y in LINES:
        f = ImageFont.truetype(FONT, size); d.text((W / 2, y + dy), s, font=f, fill=col, anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0))


def main():
    base = Image.open(os.path.join(ROOT, "out", "cover", "f00060.jpg")).convert("RGB").resize((W, H))
    img = base.copy(); text(img, 0); img.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    m = base.crop((0, MINI_Y, W, MINI_Y + 1350)); text(m, -MINI_Y); m.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg · miniatura → out/miniatura.jpg")


if __name__ == "__main__":
    if "--render" in sys.argv:
        render()
    main()
