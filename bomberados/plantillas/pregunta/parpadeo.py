"""Mapa de parpadeo de un trozo renderizado: dónde un píxel cambia y vuelve en un solo fotograma (dos caras en el mismo plano, rótulos que saltan).
Uso: python3 bomberados/plantillas/pregunta/parpadeo.py <trozo.mp4> <primer fotograma> <salida.jpg> [fotogramas por columna = 36]
Arriba, la imagen; debajo, el mapa (negro = quieto, amarillo = parpadea). El fuego, el agua y lo que gira deprisa salen siempre: lo que hay que
buscar son puntos encendidos en cosas QUIETAS (la lengüeta de la bomba centrífuga, por ejemplo)."""
import sys

import cv2
import numpy as np

v = cv2.VideoCapture(sys.argv[1]); A = int(sys.argv[2]); W = int(sys.argv[4]) if len(sys.argv) > 4 else 36
F, out, acc, n, k = [], [], None, 0, 0
while True:
    ok, im = v.read()
    if not ok:
        break
    p = cv2.resize(im, (540, 960), interpolation=cv2.INTER_AREA); F.append(p.astype(np.int16)); F = F[-3:]
    if len(F) == 3:
        d1, d2 = F[1] - F[0], F[1] - F[2]     # parpadeo: el del medio se aparta de los dos vecinos hacia el mismo lado
        m = np.where(np.sign(d1) == np.sign(d2), np.minimum(abs(d1), abs(d2)), 0).max(2).astype(np.float32)
        acc = m if acc is None else acc + m; n += 1
    k += 1
    if n == W:
        h = cv2.applyColorMap(np.clip(acc / n * 14, 0, 255).astype(np.uint8), cv2.COLORMAP_INFERNO); f = A + k - W // 2
        cv2.putText(h, f"{f} {f / 60:.2f}s", (8, 940), 0, 1, (255, 255, 255), 2); out.append(np.vstack([p, h])); acc, n = None, 0
if out:
    cv2.imwrite(sys.argv[3], np.hstack(out[:6]), [1, 80])
print(sys.argv[1].split("/")[-1], len(out), "columnas")
