"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «El Bugatti Tourbillon por dentro». Base: un fotograma del principio (el coche
en grises corriendo por el estudio blanco, visto por el dron; con la carrocería de cristal se ve el V16 por dentro), a resolución completa.
Encima, el gancho en Impact (la letra de los subtítulos; RECETA: «portada con la frase del gancho en grande»), arriba, sobre el blanco
del estudio: «16 CILINDROS…» en blanco y «Y NECESITA 3 MOTORES ELÉCTRICOS» en amarillo (el color de las palabras clave). FUENTES.md.
    python3 portada.py --render [T]     (saca out/cover/f%05d.jpg con la escena en el segundo T y compone)
    python3 portada.py [T]              (solo compone; T por defecto 0 s: la cara del coche)"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H, MINI_Y = 1080, 1920, 150
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
T = float(ARGS[0]) if ARGS else 0.0           # 0 s: la cara del Bugatti (herradura y faros) sobre el blanco; con 4,40 s (rayos X) el texto tapaba el coche
FRAME = os.path.join(ROOT, "out", "cover", "f%05d.jpg" % round(T * 60))
# (texto, color, centro en y, escala): arriba, sobre el fondo blanco (el coche queda en el centro y abajo); la cifra, más grande
LINES = [("16 CILINDROS…", (245, 245, 245), 300, 1.45), ("Y NECESITA 3 MOTORES", (255, 213, 74), 470, 1.0),
         ("ELÉCTRICOS", (255, 213, 74), 600, 1.0)]
ANCHO = 960                                    # ninguna línea más ancha que esto


def render():
    env = dict(os.environ, FPS="60", PR="1")
    subprocess.run(["node", "web/capture.mjs", "out/cover", str(T)], cwd=ROOT, env=env, check=True)


def tam():
    s = 160
    while s > 40:
        if max(ImageFont.truetype(FONT, round(s * k)).getbbox(t)[2] - ImageFont.truetype(FONT, round(s * k)).getbbox(t)[0]
               for t, _, _, k in LINES) <= ANCHO:
            return s
        s -= 2
    return s


def text(img, dy):
    s0 = tam()
    sh = Image.new("L", img.size, 0); ds = ImageDraw.Draw(sh); d = ImageDraw.Draw(img)
    for s, col, y, k in LINES:
        ds.text((W / 2, y + dy + 10), s, font=ImageFont.truetype(FONT, round(s0 * k)), fill=220, anchor="mm", stroke_width=10)
    sh = sh.filter(ImageFilter.GaussianBlur(18)); img.paste(Image.new("RGB", img.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.55)))
    for s, col, y, k in LINES:
        d.text((W / 2, y + dy), s, font=ImageFont.truetype(FONT, round(s0 * k)), fill=col, anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0))


def main():
    base = Image.open(FRAME).convert("RGB").resize((W, H))
    img = base.copy(); text(img, 0); img.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    m = base.crop((0, MINI_Y, W, MINI_Y + 1350)); text(m, -MINI_Y + 40); m.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg · miniatura → out/miniatura.jpg (letra %d)" % tam())


if __name__ == "__main__":
    if "--render" in sys.argv:
        render()
    main()
