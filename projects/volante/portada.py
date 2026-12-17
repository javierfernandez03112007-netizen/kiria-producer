"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «El volante sin barra». Base: el gancho de la versión 2 (el volante nuevo flotando
encima del eje con las DOS ruedas, unidos solo por el cable de luz, justo después de la ráfaga de «desconectado»), desde el sitio de la
cámara del gancho pero mirando más arriba, para que las piezas queden abajo y el texto arriba. Las ruedas de atrás se ocultan (en el
gancho no salen). Texto: la frase del
gancho en Impact (la letra de los subtítulos; RECETA: «portada con la frase del gancho en grande»), en blanco, y «¿Y SI FALLA?» en amarillo
(el color de las palabras clave). La miniatura sale de la misma cámara con más ángulo, para que quepan el texto y las piezas enteras.
    python3 portada.py --render     (saca out/cover/f00000.jpg y f00001.jpg a tamaño real y compone)
    python3 portada.py              (solo compone)"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y = 1080, 1920, 300
T_ESTADO = 0.95                                   # la ráfaga de luz acaba de bajar por el cable
CAM_916 = [4.449, 2.163, 7.601, 0.0, 1.86, 1.5, 34]  # la cámara del gancho mirando más arriba: piezas en ≈ 860–1780 px
CAM_45 = [4.449, 2.163, 7.601, 0.0, 1.72, 1.5, 40]   # más abierta: ≈ 830–1600 px → en el recorte, 530–1300
OCULTA = "K.P.ruedas[2].piv.visible = false; K.P.ruedas[3].piv.visible = false;"
WH, GO = (245, 245, 245), (255, 213, 74)
# (texto, color, centro en y, escala)
LINES = [("MERCEDES HA DESCONECTADO", WH, 330, 1.0), ("EL VOLANTE DE LAS RUEDAS", WH, 455, 1.0), ("¿Y SI FALLA?", GO, 625, 1.45)]
LINES_45 = [(s, c, y, k) for (s, c, _, k), y in zip(LINES, (105, 228, 395))]
ANCHO = 960                                       # ninguna línea más ancha que esto


def render():
    cams = ",".join("[%s,%s]" % (",".join(map(str, c)), T_ESTADO) for c in (CAM_916, CAM_45))
    env = dict(os.environ, FPS="1", PR="1", LABINIT="window.CAMS = [%s];" % cams, EVAL=OCULTA)
    subprocess.run(["node", "web/capture.mjs", "out/cover", "0,1"], cwd=ROOT, env=env, check=True)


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
    a = Image.open(os.path.join(ROOT, "out", "cover", "f00000.jpg")).convert("RGB").resize((W, H))
    s1 = text(a, LINES); a.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    b = Image.open(os.path.join(ROOT, "out", "cover", "f00001.jpg")).convert("RGB").resize((W, H)).crop((0, MINI_Y, W, MINI_Y + 1350))
    s2 = text(b, LINES_45); b.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg (letra %d) · miniatura → out/miniatura.jpg (letra %d)" % (s1, s2))


if __name__ == "__main__":
    if "--render" in sys.argv:
        render()
    main()
