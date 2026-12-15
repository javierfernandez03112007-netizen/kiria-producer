"""Portada (1080 × 1920) y miniatura 4:5 (1080 × 1350) de «La IA en la calle».

Base: el cocinero (IMG_9064, el original de 1080p) en el segundo 19,1, cuando habla moviendo las manos y con el micro en la mano, en
color y con el mismo «look» que el vídeo (montaje.look). Encima, la frase del gancho en Anton, como en el primer segundo del vídeo
(RECETA: «portada con la frase del gancho en grande»): «LO QUE HACEN LAS MANOS NO LO HACE LA IA», con MANOS e IA en amarillo (sin
comillas: en Anton las «» parecen flechas).
    python3 portada.py [T]          → out/portada.jpg y out/miniatura.jpg"""
import os
import sys

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ROOT)
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
sys.argv = sys.argv[:1]
import montaje as M  # noqa: E402

W, H = 1080, 1920
T = float(ARGS[0]) if ARGS else 19.10
CLIP = "IMG_9064"
ESC, X0, Y0 = 1.8, 40, 556            # recorte de la grabación (píxeles del original de 1080 de ancho): él solo, la cara arriba
LINEAS = [(["LO", "QUE", "HACEN"], 140), (["LAS", "MANOS"], 195), (["NO", "LO", "HACE"], 140), (["LA", "IA"], 275)]
AMARILLAS = {"MANOS", "IA"}
CENTRO_Y = 1240                       # centro del bloque de la frase
MINI_Y = 305                          # miniatura: recorte 4:5 desde aquí (gorra arriba, frase entera abajo)


def base():
    lec = M.Lector(M.fuente(CLIP), T, 1)
    src = lec.lee().copy()
    lec.cierra()
    m = np.array([[ESC, 0, -X0 * ESC], [0, ESC, -Y0 * ESC]], np.float64)
    img = cv2.warpAffine(src, m, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
    img = M.look(img.astype(np.float32) / 255, False)
    yy = np.arange(H, dtype=np.float32)[:, None, None]
    img = img * (1 - 0.55 * np.clip((yy - 760) / 560, 0, 1) ** 1.4)      # más oscuro abajo, donde va la frase
    return np.clip(img, 0, 1)


def pega(img, rgb, a, x, y):
    h, w = a.shape
    x, y = int(round(x)), int(round(y))
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    if x1 <= x0 or y1 <= y0:
        return
    aa = a[y0 - y:y1 - y, x0 - x:x1 - x, None]
    img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - aa) + rgb[y0 - y:y1 - y, x0 - x:x1 - x]


def frase(img):
    filas, y = [], 0.0
    for k, (ws, size) in enumerate(LINEAS):
        f = M.anton(size)
        cap = -f.getbbox("H", anchor="ls")[1]
        sp = size * 0.22
        anchos = [f.getlength(w) for w in ws]
        tot = sum(anchos) + sp * (len(ws) - 1)
        e = min(1.0, 990 / tot)
        y += cap * e if k == 0 else cap * e + 0.19 * size * e
        filas.append((ws, size, e, anchos, sp, tot, y))
    alto = y
    for ws, size, e, anchos, sp, tot, yb in filas:
        x = W / 2 - tot * e / 2
        base_y = CENTRO_Y - alto / 2 + yb
        for w, an in zip(ws, anchos):
            s = int(round(size * e))
            rgb, a, pad, asc = M.letrero(w, s, M.GO if w in AMARILLAS else "#FFFFFF", max(6, int(s * 0.055)))
            pega(img, rgb, a, x + an * e / 2 - a.shape[1] / 2, base_y - pad - asc)
            x += (an + sp) * e
    return CENTRO_Y - alto / 2, CENTRO_Y + alto / 2


def main():
    img = base()
    arriba, abajo = frase(img)
    out = (img * 255).round().astype(np.uint8)
    cv2.imwrite(os.path.join(ROOT, "out", "portada.jpg"), out, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(os.path.join(ROOT, "out", "miniatura.jpg"), out[MINI_Y:MINI_Y + 1350], [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(f"portada → out/portada.jpg · miniatura → out/miniatura.jpg (frase de y={arriba:.0f} a {abajo:.0f}; miniatura {MINI_Y}–{MINI_Y + 1350})")


if __name__ == "__main__":
    main()
