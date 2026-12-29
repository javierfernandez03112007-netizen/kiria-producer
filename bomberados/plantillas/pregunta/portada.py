"""Miniatura de una Pregunta del día: un fotograma con la pregunta y las 4 opciones + titular en Impact.
Uso: python3 bomberados/plantillas/pregunta/portada.py projects/<p>   (necesita out/frames)
→ out/portada.jpg (1080x1920) y out/portada_grid.jpg (1080x1440, el recorte de la cuadrícula del perfil).
Textos en pregunta.json → "portada": {"titulo": "...", "etiqueta": "...", "desfase": 1.3}; fotograma: «desfase» s (1,3 por defecto)
después de que salgan las opciones.
Opcionales en "portada": "baja" (px que baja el rótulo entero; con 40 no toca el borde de la cuadrícula), "tam" (tamaño del titular, 118)
"oscurecer" (true, o de 0 a 1 para oscurecer menos el fondo), "foto" (imagen de 1080 × 1920 hecha aparte, con ruta desde el proyecto, en
vez de un fotograma: para dejar sitio al titular sin tapar una cara) y "etiqueta": "" (sin la pastilla de arriba)."""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
sys.path.insert(0, REPO)
from engine.subs import norm  # noqa: E402

PROJ = os.path.join(REPO, sys.argv[1])
_cfg = os.path.join(PROJ, "pregunta.json")
Q = json.load(open(_cfg if os.path.exists(_cfg) else os.path.join(PROJ, "video.json")))
LINES = json.load(open(os.path.join(PROJ, "tiempos.json")))
IMPACT = os.path.join(REPO, "engine", "fonts", "BebasNeue-Regular.ttf" if Q.get("estilo") == "app" else "impact.ttf")
P = Q.get("portada", {})


def at(spec):
    word, k, line = spec
    hits = [w for w in LINES[line - 1]["words"] if norm(w["w"]) == norm(word)]
    return hits[k - 1]["start"] - 0.03


if P.get("foto"):
    fi = P["foto"]
    im = Image.open(os.path.join(PROJ, P["foto"])).convert("RGB")
    if im.size != (1080, 1920):
        im = im.resize((1080, 1920), Image.LANCZOS)
else:
    fi = int(round((P["t"] if "t" in P else at(Q["cues"]["opciones"]) + P.get("desfase", 1.3)) * 60))   # «t»: segundo exacto; si no, «desfase» tras las opciones
    im = Image.open(os.path.join(PROJ, "out", "frames", f"f{fi:05d}.jpg")).convert("RGB")
W = im.width


def centered(d, y, s, size, fill, stroke=9):
    f = ImageFont.truetype(IMPACT, size)
    while d.textlength(s, font=f) > W - 80:
        size -= 4
        f = ImageFont.truetype(IMPACT, size)
    d.text(((W - d.textlength(s, font=f)) / 2, y), s, font=f, fill=fill, stroke_width=stroke, stroke_fill="#000000")


if P.get("oscurecer"):                 # fondo claro detrás del titular: degradado oscuro arriba para que se lea
    sh = Image.new("L", im.size, 0)
    for y in range(0, 640):
        a = int(170 * float(P["oscurecer"]) * min(1, (640 - y) / 260))
        ImageDraw.Draw(sh).line([(0, y), (W, y)], fill=a)
    im = Image.composite(Image.new("RGB", im.size, (8, 6, 6)), im, sh)
glow = Image.new("RGBA", im.size, (0, 0, 0, 0))
ImageDraw.Draw(glow).ellipse((90, 230, 990, 520), fill=(255, 110, 30, 110))
im = Image.alpha_composite(im.convert("RGBA"), glow.filter(ImageFilter.GaussianBlur(70))).convert("RGB")
d = ImageDraw.Draw(im)
TE = P.get("tam_etiqueta", 46)      # la pastilla de encima del titular: a 46 no se lee en la cuadrícula del perfil; hasta unos 90 cabe con tres o cuatro palabras
f = ImageFont.truetype(IMPACT, TE)
lab = P.get("etiqueta", "PREGUNTA DE EXAMEN OFICIAL")
lw = d.textlength(lab, font=f)
B = P.get("baja", 0)
if lab:
    d.rounded_rectangle(((W - lw) / 2 - 28, 236 + B, (W + lw) / 2 + 28, 254 + TE + B), radius=(18 + TE) // 2, fill="#FF5A4E")
    d.text(((W - lw) / 2, 242 + B), lab, font=f, fill="#FFFFFF")
centered(d, 260 + TE + B, P.get("titulo", "¿LA SABES?"), P.get("tam", 118), "#F2B233")
os.makedirs(os.path.join(PROJ, "out"), exist_ok=True)
im.save(os.path.join(PROJ, "out", "portada.jpg"), quality=94)
im.crop((0, 240, W, 1680)).save(os.path.join(PROJ, "out", "portada_grid.jpg"), quality=94)
print("ok → out/portada.jpg, out/portada_grid.jpg (fotograma", fi, ")")
