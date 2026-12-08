"""Portada (1080x1920) y miniatura 4:5 (1080x1350) de «Sentadilla: ¿cuál de los dos?». Base: los dos atletas abajo del todo de la
sentadilla en el instante 2,9 s (A a medias a la izquierda, B hasta abajo a la derecha, el glúteo mayor en rojo), con una cámara algo
más cerca que la del plano 1 y sin HUD. Encima, la frase del gancho en Impact (la letra de los subtítulos; RECETA: «portada con la
frase del gancho en grande»): «¿CUÁL GANA EL» en blanco y «TRIPLE DE GLÚTEO?» en amarillo (el color de las palabras clave), y las
letras A y B sobre cada atleta como en las tarjetas del vídeo. FUENTES.md.
    python3 portada.py            (si falta out/portada_base/f00174.jpg, la renderiza con web/capture.mjs)"""
import os
import subprocess

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(ROOT, "..", "..", "engine", "fonts", "impact.ttf")
W, H = 1080, 1920
T = 2.9
BASE = os.path.join(ROOT, "out", "portada_base", "f%05d.jpg" % round(T * 60))
CAM = "[-1.348,1.40,-7.374,-0.03,1.00,0.1,30]"             # posición y punto al que mira: los dos atletas en la mitad de abajo
# (texto, color, centro en y, escala); «TRIPLE DE GLÚTEO?», lo que se pregunta, más grande
LINES = [("¿CUÁL GANA EL", (245, 245, 245), 395, 1.0), ("TRIPLE DE GLÚTEO?", (255, 213, 74), 545, 1.12)]
ANCHO = 980                                                  # ninguna línea más ancha que esto
LETRAS = [("A", 213, 690), ("B", 930, 872)]                  # (letra, x, y): encima de la cabeza de cada atleta
TINTA, BLANCO = (28, 30, 34), (250, 250, 248)
MINI_Y, MINI_DY = 250, 0                                     # miniatura: recorte 4:5 desde y=250 (frase, letras y atletas)


def tam():
    s = 200
    while s > 40:
        if max(ImageFont.truetype(FONT, round(s * k)).getbbox(t)[2] - ImageFont.truetype(FONT, round(s * k)).getbbox(t)[0]
               for t, _, _, k in LINES) <= ANCHO:
            return s
        s -= 2
    return s


def letras(img, dy):
    d = ImageDraw.Draw(img); f = ImageFont.truetype(FONT, 92)
    for s, x, y in LETRAS:
        y += dy; r = 62
        d.ellipse((x - r - 6, y - r - 6, x + r + 6, y + r + 6), fill=BLANCO)          # halo blanco, como el HUD
        d.ellipse((x - r, y - r, x + r, y + r), fill=BLANCO, outline=TINTA, width=9)
        d.text((x, y + 3), s, font=f, fill=TINTA, anchor="mm")


def text(img, dy):
    s0 = tam()
    sh = Image.new("L", img.size, 0); ds = ImageDraw.Draw(sh); d = ImageDraw.Draw(img)
    for s, col, y, k in LINES:
        ds.text((W / 2, y + dy + 10), s, font=ImageFont.truetype(FONT, round(s0 * k)), fill=220, anchor="mm", stroke_width=10)
    sh = sh.filter(ImageFilter.GaussianBlur(18)); img.paste(Image.new("RGB", img.size, (0, 0, 0)), (0, 0), sh.point(lambda v: int(v * 0.55)))
    for s, col, y, k in LINES:
        d.text((W / 2, y + dy), s, font=ImageFont.truetype(FONT, round(s0 * k)), fill=col, anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0))


def main():
    if not os.path.exists(BASE):
        env = dict(os.environ, FPS="60", LABINIT="window.LAB={sinHud:true,cam:%s}" % CAM)
        subprocess.run(["node", "capture.mjs", os.path.dirname(BASE), str(T)], cwd=os.path.join(ROOT, "web"), env=env, check=True)
    base = Image.open(BASE).convert("RGB").resize((W, H))
    img = base.copy(); letras(img, 0); text(img, 0); img.save(os.path.join(ROOT, "out", "portada.jpg"), quality=95)
    m = base.crop((0, MINI_Y, W, MINI_Y + 1350)); letras(m, -MINI_Y); text(m, MINI_DY - MINI_Y)
    m.save(os.path.join(ROOT, "out", "miniatura.jpg"), quality=95)
    print("portada → out/portada.jpg · miniatura → out/miniatura.jpg (letra %d)" % tam())


if __name__ == "__main__":
    main()
