"""Hoja de contactos. Uso: python3 bomberados/plantillas/pregunta/hoja.py <carpeta | a.jpg,b.jpg,…> <salida.jpg> [columnas] [ancho de cada foto]"""
import glob
import os
import sys

from PIL import Image, ImageDraw

src, out = sys.argv[1], sys.argv[2]
cols, w = int(sys.argv[3]) if len(sys.argv) > 3 else 7, int(sys.argv[4]) if len(sys.argv) > 4 else 288
fs = sorted(glob.glob(src + "/*.jpg")) if os.path.isdir(src) else src.split(",")
h = w * 16 // 9
H = Image.new("RGB", (w * cols, h * ((len(fs) + cols - 1) // cols)))
for i, f in enumerate(fs):
    im = Image.open(f).convert("RGB").resize((w, h), Image.LANCZOS)
    ImageDraw.Draw(im).text((6, 4), os.path.basename(f)[:-4], fill=(255, 255, 0))
    H.paste(im, ((i % cols) * w, (i // cols) * h))
H.save(out, quality=88)
print(out, H.size)
