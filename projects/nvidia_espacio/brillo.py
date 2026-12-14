"""Brillo medio de cada fotograma en un tramo: python3 projects/nvidia_espacio/brillo.py DIR FPS T0 T1  (marca con * los casi negros)."""
import sys, os
import cv2

d, fps, t0, t1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
for i in range(int(round(t0 * fps)), int(round(t1 * fps)) + 1):
    p = os.path.join(d, f"f{i:05d}.jpg")
    if not os.path.exists(p):
        print(f"{i:5d} {i / fps:6.3f}  (falta)"); continue
    im = cv2.imread(p, cv2.IMREAD_GRAYSCALE)
    m = float(im.mean())
    print(f"{i:5d} {i / fps:6.3f} {m:6.1f} {'*' if m < 6 else ''}{'#' * int(m / 3)}")
