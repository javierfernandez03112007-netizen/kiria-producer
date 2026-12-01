# Piezas recortadas de la grabación real del Profe IA (bomberados/app/app_ia_por_dentro_2026-11-03.mp4, 1206×2340) para jugar
# con ellas en el anuncio (no se pega la pantalla tal cual): app/*.png (en el repo, ya hechas; las máquinas no tienen OpenCV).
# Sin la cabecera (créditos y «Comprar») ni el principio de la grabación (la foto de la cuenta).
import os, subprocess
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "..", "bomberados", "app", "app_ia_por_dentro_2026-11-03.mp4")
D = os.path.join(HERE, "app"); os.makedirs(D, exist_ok=True)
F = os.path.join(HERE, "out", "app"); os.makedirs(F, exist_ok=True)   # fotogramas enteros: fuera del repo


def frame(t):
    p = f"{F}/f_{t}.png"
    if not os.path.exists(p):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", SRC, "-frames:v", "1", "-q:v", "1", p], check=True)
    return cv2.imread(p)


def redondo(im, r):                      # esquinas redondeadas (alfa)
    h, w = im.shape[:2]; m = np.zeros((h, w), np.uint8)
    cv2.rectangle(m, (r, 0), (w - 1 - r, h - 1), 255, -1); cv2.rectangle(m, (0, r), (w - 1, h - 1 - r), 255, -1)
    for cx, cy in ((r, r), (w - 1 - r, r), (r, h - 1 - r), (w - 1 - r, h - 1 - r)): cv2.circle(m, (cx, cy), r, 255, -1, cv2.LINE_AA)
    return np.dstack([im, m])


a, e, q, r, s, p = frame(2.5), frame(6), frame(9), frame(21), frame(23), frame(25)
# el orbe del asistente (círculo con alfa)
cx, cy, R = 603, 734, 113
o = a[cy - R:cy + R, cx - R:cx + R].copy()
m = np.zeros(o.shape[:2], np.uint8); cv2.circle(m, (R, R), R - 3, 255, -1, cv2.LINE_AA)
cv2.imwrite(f"{D}/orbe.png", np.dstack([o, m]))
cv2.imwrite(f"{D}/filtro.png", redondo(a[2150:2240, 100:548], 40))      # «Todos los manuales»
cv2.imwrite(f"{D}/escribiendo.png", e[628:1004, 96:1112])                 # la pregunta escrita, con el botón de enviar
cv2.imwrite(f"{D}/pregunta.png", redondo(q[463:1366, 252:1105], 34))      # la pregunta enviada (burbuja naranja)
cv2.imwrite(f"{D}/cargando.png", q[1462:1700, 90:1110])                   # el asistente pensando
cv2.imwrite(f"{D}/respuesta.png", r[492:1172, 222:1104])                  # la respuesta: b) + la explicación
cv2.imwrite(f"{D}/fuente1.png", redondo(s[892:1166, 222:1100], 26))       # la fuente: MF0404 … p. 228
cv2.imwrite(f"{D}/pagina.png", p[380:2000, 30:1176])                      # la página del manual
print("ok", D)
