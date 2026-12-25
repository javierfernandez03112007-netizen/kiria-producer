"""Cómo se mueve el fondo del vuelo (n12) de un fotograma a otro, mirando solo las nubes.  →  out/ia/vuelo/T.npy  (una matriz 3×3 por fotograma: del fotograma al 0). Primero de todo; luego fondo_vuelo.py.

    /opt/vis/bin/python alinea.py        (≈ 40 s)
"""
import os

import cv2
import numpy as np

from fondo_vuelo import SAL, video

if __name__ == '__main__':
    v = video('n12_p.mp4')
    sift, puntos = cv2.SIFT_create(1800, contrastThreshold=.006), []
    for q in v:
        g = cv2.GaussianBlur(cv2.cvtColor(q, cv2.COLOR_BGR2GRAY), (0, 0), 1.2)
        m = cv2.erode(((g < 120) * 255).astype(np.uint8), np.ones((41, 41), np.uint8))               # ni él ni sus chorros
        m[:930] = 0                                         # ni el cielo
        puntos.append(sift.detectAndCompute(cv2.createCLAHE(3, (8, 8)).apply(g), m))
    T, bf = [np.eye(3)], cv2.BFMatcher()
    for (kb, db), (ka, da) in zip(puntos, puntos[1:]):
        ok = [a for a, b in bf.knnMatch(da, db, k=2) if a.distance < .7 * b.distance]
        M, _ = cv2.estimateAffinePartial2D(np.float32([ka[a.queryIdx].pt for a in ok]), np.float32([kb[a.trainIdx].pt for a in ok]), ransacReprojThreshold=1.5)
        T.append(T[-1] @ np.vstack([M, [0, 0, 1]]))
    os.makedirs(SAL, exist_ok=True)
    np.save(os.path.join(SAL, 'T.npy'), np.array(T))
    print(len(T), T[-1].round(3).tolist())
