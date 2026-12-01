# Piezas recortadas de la grabación real de la app (bomberados/app/app_ruleta_1vs1_movil.mp4, 1206×2622) para jugar con
# ellas en el anuncio (no se pega la pantalla tal cual): app/*.png (en el repo, ya hechas; las máquinas no tienen OpenCV).
# La foto de la cuenta y el nombre del rival se tapan.
import os, subprocess
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "..", "bomberados", "app", "app_ruleta_1vs1_movil.mp4")
D = os.path.join(HERE, "app"); os.makedirs(D, exist_ok=True)
F = os.path.join(HERE, "out", "app"); os.makedirs(F, exist_ok=True)   # fotogramas enteros (con la foto de la cuenta): fuera del repo

def frame(t):
    p = f"{F}/f_{t}.png"
    if not os.path.exists(p):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", SRC, "-frames:v", "1", "-q:v", "1", p], check=True)
    return cv2.imread(p)

a, q, r = frame(2.0), frame(8.6), frame(17.0)
cx, cy, R = 602, 1262, 512
w = a[cy - R:cy + R, cx - R:cx + R].copy()                                   # la ruleta (círculo)
m = np.zeros(w.shape[:2], np.uint8); cv2.circle(m, (R, R), R - 2, 255, -1, cv2.LINE_AA)
cv2.imwrite(f"{D}/ruleta.png", np.dstack([w, m]))
R2 = 98                                                                      # su centro con la aguja (no gira)
hub = a[cy - R2 - 40:cy + R2, cx - R2:cx + R2].copy()
m = np.zeros(hub.shape[:2], np.uint8); cv2.circle(m, (R2, R2 + 40), R2 - 18, 255, -1, cv2.LINE_AA)
cv2.fillPoly(m, [np.array([[R2, 0], [R2 - 34, 62], [R2 + 34, 62]], np.int32)], 255, cv2.LINE_AA)
cv2.imwrite(f"{D}/centro.png", np.dstack([hub, m]))
cv2.imwrite(f"{D}/boton.png", a[1815:1981, 266:941])                          # «¡Girar la Ruleta!»
cv2.imwrite(f"{D}/cabecera.png", q[715:830, 90:1110])                         # 60 s · Específico de Bombero · IPCI
cv2.imwrite(f"{D}/tema.png", q[715:830, 500:1110])
cv2.imwrite(f"{D}/enunciado.png", q[835:1240, 95:1110])
for i, (y0, y1) in enumerate([(1262, 1395), (1408, 1612), (1610, 1745), (1758, 1945)]):
    cv2.imwrite(f"{D}/opcion{i}.png", q[y0:y1, 95:1110])
cv2.imwrite(f"{D}/justificar.png", r[610:740, 100:420])
cv2.imwrite(f"{D}/incorrecto.png", r[630:930, 380:850])
cv2.imwrite(f"{D}/buena.png", r[1370:1480, 150:1050])
cv2.imwrite(f"{D}/fuente.png", r[1905:1990, 230:960])
# la pantalla del móvil del principio, sin la foto de la cuenta ni el nombre del rival; y la misma sin la ruleta
p = a.copy()
cv2.circle(p, (313, 446), 62, (24, 22, 26), -1, cv2.LINE_AA)
cv2.putText(p, "TU", (285, 462), cv2.FONT_HERSHEY_DUPLEX, 1.1, (40, 120, 255), 2, cv2.LINE_AA)
cv2.rectangle(p, (370, 590), (640, 652), (22, 20, 24), -1)
cv2.putText(p, "RIVAL", (380, 636), cv2.FONT_HERSHEY_DUPLEX, 1.2, (200, 200, 200), 2, cv2.LINE_AA)
cv2.imwrite(f"{D}/pantalla.png", p)
cv2.circle(p, (602, 1262), 520, (22, 20, 24), -1, cv2.LINE_AA); cv2.circle(p, (602, 1262), 520, (60, 56, 62), 4, cv2.LINE_AA)
cv2.imwrite(f"{D}/pantalla_vacia.png", p)
print("ok", D)
