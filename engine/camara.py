"""Mide la cámara de un vídeo a partir de sus fotogramas (engine/REFERENCIAS.md, «Medición»): por cada medio segundo, el acercamiento (% por segundo),
el desplazamiento (anchos de cuadro por segundo) y el giro (° por segundo), y los cortes (diferencia media con el fotograma anterior > 4 × la mediana).
Puntos ORB entre fotogramas seguidos y cv2.estimateAffinePartial2D. Referencias: cámara tranquila = acercamiento ≤ 3 %/s y desplazamiento ≤ 0,02
anchos/s; un acento por idea ≈ +50 %/s durante ≈ 1 s que luego frena.

    python3 engine/camara.py projects/<p>/out/prev [fps=30]        (fotogramas f00000.jpg…)
"""
import glob
import os
import sys

import cv2
import numpy as np


def main(d, fps=30.0):
    fs = sorted(glob.glob(os.path.join(d, "f*.jpg")))
    orb = cv2.ORB_create(1500)
    bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
    prev = None
    rows = []                     # (t, zoom por fotograma, dx, dy, giro, diferencia media)
    for f in fs:
        im = cv2.imread(f, cv2.IMREAD_GRAYSCALE)
        h, w = im.shape
        im = im[int(h * 0.06):int(h * 0.82)]            # sin la zona de la interfaz de la app
        t = int(os.path.basename(f)[1:6]) / fps
        if prev is not None:
            diff = float(np.mean(cv2.absdiff(im, prev[1])))
            z, dx, dy, rot = 1.0, 0.0, 0.0, 0.0
            k1, d1 = orb.detectAndCompute(prev[1], None)
            k2, d2 = orb.detectAndCompute(im, None)
            if d1 is not None and d2 is not None and len(k1) > 20 and len(k2) > 20:
                m = bf.match(d1, d2)
                if len(m) > 12:
                    a = np.float32([k1[x.queryIdx].pt for x in m]); b = np.float32([k2[x.trainIdx].pt for x in m])
                    M, inl = cv2.estimateAffinePartial2D(a, b, method=cv2.RANSAC, ransacReprojThreshold=3)
                    if M is not None and inl is not None and inl.sum() > 10:
                        z = float(np.hypot(M[0, 0], M[1, 0])); rot = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
                        dx, dy = float(M[0, 2]) / w, float(M[1, 2]) / w
            rows.append((t, z, dx, dy, rot, diff))
        prev = (t, im)
    if not rows:
        sys.exit("sin fotogramas")
    med = np.median([r[5] for r in rows]) + 1e-6
    cuts = [r[0] for r in rows if r[5] > 4 * med]
    print(f"{len(fs)} fotogramas · cortes (diferencia > 4 × mediana {med:.1f}): " + ", ".join(f"{c:.2f}" for c in cuts))
    print("  t      acerc.%/s  despl.anchos/s  giro°/s")
    end = rows[-1][0]
    for t0 in np.arange(0, end, 0.5):
        rr = [r for r in rows if t0 <= r[0] < t0 + 0.5 and r[0] not in cuts]
        if not rr:
            continue
        zs = (np.prod([r[1] for r in rr]) ** (1 / len(rr)) - 1) * fps * 100
        sh = np.mean([np.hypot(r[2], r[3]) for r in rr]) * fps
        ro = np.mean([r[4] for r in rr]) * fps
        flag = "  ← acento" if abs(zs) > 15 or sh > 0.1 else ("" if abs(zs) <= 3 and sh <= 0.02 else "  · se mueve")
        print(f"  {t0:5.1f}  {zs:+7.1f}   {sh:7.3f}        {ro:+6.1f}{flag}")


if __name__ == "__main__":
    main(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 30.0)
