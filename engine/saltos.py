"""Busca SALTOS en los fotogramas de un vídeo antes de entregarlo: cosas que aparecen, desaparecen o cambian de luz de un fotograma al siguiente
(lo que la vista previa pequeña esconde). Marca el paso i → i+1 cuando su diferencia media es > 3 × la mediana de los 16 pasos vecinos (+2).
Los cortes buscados (destellos, cambios de zona, cortes secos en un cambio de idea) también salen: mirarlos uno a uno y descartar los queridos.

    python3 engine/saltos.py projects/<proyecto>/out/frames [desde hasta]

Lección del vídeo del chip (1-12-2026): había 8 saltos que no se veían en la vista previa."""
import glob
import os
import sys
from multiprocessing import Pool

import cv2
import numpy as np

D = sys.argv[1]
FS = sorted(glob.glob(os.path.join(D, "f[0-9][0-9][0-9][0-9][0-9].jpg")))
NUM = {int(os.path.basename(f)[1:6]): f for f in FS}
A = int(sys.argv[2]) if len(sys.argv) > 2 else min(NUM)
B = int(sys.argv[3]) if len(sys.argv) > 3 else max(NUM)
FPS = int(os.environ.get("FPS", 60))


def load(i):
    return cv2.resize(cv2.imread(NUM[i], 0), (270, 480)).astype(np.float32)


def diff(i):
    return np.abs(load(i) - load(i + 1)).mean() if i in NUM and i + 1 in NUM else 0.0


if __name__ == "__main__":
    idx = list(range(A, B))
    with Pool(os.cpu_count() or 4) as p:
        dd = dict(zip(idx, p.map(diff, idx)))
    n = 0
    for i in idx:
        nb = [dd[j] for j in range(i - 8, i + 9) if j != i and j in dd]
        m = float(np.median(nb)) if nb else 0.0
        if dd[i] > 3 * m + 2 and dd[i] > 4:
            n += 1
            print(f"f{i}→{i + 1}  t={i / FPS:.2f} s  diferencia {dd[i]:.1f} (vecinos {m:.1f})")
    print(f"{n} saltos en {len(idx)} pasos")
