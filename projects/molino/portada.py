"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «El niño del molino». Base: el gancho (el chico de espaldas mirando el molino con la
bici arriba y la casa con la ventana encendida, al atardecer), con la cámara del fotograma 0 más atrás y mirando más arriba, para que el
molino quede abajo y el cielo arriba para el texto. Texto: la frase del gancho en Impact (la letra de los subtítulos; RECETA: «portada con
la frase del gancho en grande»), en blanco, y «CON UNA BICI ROTA» en amarillo (el color de las palabras clave).
    python3 portada.py --render     (saca out/cover/a/f00000.jpg y out/cover/b/f00000.jpg a tamaño real y compone)
    python3 portada.py              (solo compone)"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y = 1080, 1920, 240
CAM_916 = [4.6, 1.05, 9.4, -1.0, 4.05, 0.8, 54]      # [cámara xyz, mira xyz, fov]: el molino y la casa en ≈ 700–1920 px
CAM_45 = [4.6, 1.05, 9.4, -1.0, 4.05, 0.8, 68]       # más abierta: en el recorte 4:5 el texto arriba y el molino entero debajo
WH, GO = (245, 245, 245), (255, 213, 74)
# (texto, color, centro en y, escala)
LINES = [("UN NIÑO DE 14 AÑOS", WH, 250, 1.0), ("SACA LUZ DEL VIENTO", WH, 380, 1.0), ("CON UNA BICI ROTA", GO, 525, 1.12)]
LINES_45 = [(s, c, y, k) for (s, c, _, k), y in zip(LINES, (110, 235, 375))]
ANCHO = 960                                       # ninguna línea más ancha que esto


def render():
    procs = []
    for sub, cam in (("a", CAM_916), ("b", CAM_45)):
        env = dict(os.environ, FPS="1", PR="1", LABINIT="window.DBG_MB = 8; window.DBG_CAM = [%s];" % ",".join(map(str, cam)))
        procs.append(subprocess.Popen(["node", "web/capture.mjs", "out/cover/" + sub, "0"], cwd=ROOT, env=env))
    for p in procs:
        p.wait()


def tam(lines):
    s = 160
    while s > 40:
        if max(ImageFont.truetype(FONT, round(s * k)).getbbox(t)[2] - ImageFont.truetype(FONT, round(s * k)).getbbox(t)[0]
               for t, _, _, k in lines) <= ANCHO:
            return s
        s -= 2
    return s


def text(img, lines):
    s0 = tam(lines)
    sh = Image.new("L", img.size, 0); ds = ImageDraw.Draw(sh); d = ImageDraw.Draw(img)
    for s, col, y, k in lines:
        ds.text((W / 2, y + 10), s, font=ImageFont.truetype(FONT, round(s0 * k)), fill=220, anchor="mm", stroke_width=10)
    sh = sh.filter(ImageFilter.GaussianBlur(18)); img.paste(Image.new("RGB", img.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.55)))
    for s, col, y, k in lines:
        d.text((W / 2, y), s, font=ImageFont.truetype(FONT, round(s0 * k)), fill=col, anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0))
    return s0


def main():
    a = Image.open(os.path.join(ROOT, "out", "cover", "a", "f00000.jpg")).convert("RGB").resize((W, H))
    s1 = text(a, LINES); a.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    b = Image.open(os.path.join(ROOT, "out", "cover", "b", "f00000.jpg")).convert("RGB").resize((W, H)).crop((0, MINI_Y, W, MINI_Y + 1350))
    s2 = text(b, LINES_45); b.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg (letra %d) · miniatura → out/miniatura.jpg (letra %d)" % (s1, s2))


if __name__ == "__main__":
    if "--render" in sys.argv:
        render()
    main()
