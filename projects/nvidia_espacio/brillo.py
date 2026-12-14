"""Brillo medio de cada fotograma en un tramo: python3 projects/nvidia_espacio/brillo.py DIR FPS T0 T1  (marca con * los casi negros).
Con RACHAS=1 solo lista las rachas de fotogramas negros (brillo < 1,5) y oscuros (< 6) de 3 o más: pasarlo por el vídeo ENTERO antes de
entregar (regla de Javi: nada de fundidos, como mucho 3–4 fotogramas oscuros en movimiento; mirar a ojo cada racha negra larga)."""
import sys, os
import cv2

d, fps, t0, t1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
rachas = os.environ.get("RACHAS") == "1"
vals = []
for i in range(int(round(t0 * fps)), int(round(t1 * fps)) + 1):
    p = os.path.join(d, f"f{i:05d}.jpg")
    if not os.path.exists(p):
        if not rachas: print(f"{i:5d} {i / fps:6.3f}  (falta)")
        continue
    im = cv2.imread(p, cv2.IMREAD_GRAYSCALE)
    m = float(im.mean())
    vals.append((i, m))
    if not rachas: print(f"{i:5d} {i / fps:6.3f} {m:6.1f} {'*' if m < 6 else ''}{'#' * int(m / 3)}")
if rachas:
    for nombre, lim, minimo in (("negro", 1.5, 1), ("oscuro", 6.0, 3)):
        run = []
        for i, m in vals + [(None, 999.0)]:
            if m < lim: run.append((i, m)); continue
            if len(run) >= minimo:
                print(f"{nombre:6s} {run[0][0] / fps:6.3f}–{run[-1][0] / fps:6.3f}  {len(run):3d} fotogramas  (mín {min(x[1] for x in run):.1f})")
            run = []
