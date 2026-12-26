"""Saltos y parpadeos entre fotogramas seguidos de out/frames (≈ 15 s para 2.100 fotogramas).
Uso: python3 bomberados/plantillas/pregunta/saltos.py projects/<p>
«x2.0»: ese cambio es el doble de lo normal a su alrededor (un corte, un destello o algo que aparece de golpe). Repetidos: fotogramas iguales al anterior."""
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np

D = os.path.join(sys.argv[1], "out", "frames")
F = sorted(f for f in os.listdir(D) if f.endswith(".jpg"))
faltan = sorted(set(range(int(F[-1][1:6]) + 1)) - {int(f[1:6]) for f in F})
if faltan:
    print("FALTAN fotogramas:", len(faltan), faltan[:12])
cv2.setNumThreads(1)
with ThreadPoolExecutor(3) as p:
    G = np.stack(list(p.map(lambda f: cv2.cvtColor(cv2.imread(os.path.join(D, f), cv2.IMREAD_REDUCED_COLOR_4), cv2.COLOR_BGR2GRAY), F))).astype(np.float32)
d = np.abs(np.diff(G, axis=0)).mean((1, 2))
r = d / np.maximum([np.median(d[max(0, i - 6):i + 7]) for i in range(len(d))], 0.6)
b = np.abs(np.diff(G.mean((1, 2))))
print("saltos (segundo, cambio medio, veces lo normal):")
for i in np.argsort(-r)[:12]:
    print(f"  {(i + 1) / 60:7.3f}  {d[i]:5.1f}  x{r[i]:.2f}")
print("brillo, mayores cambios:", [(round((i + 1) / 60, 2), round(float(b[i]), 1)) for i in np.argsort(-b)[:8]])
print("fotogramas repetidos:", int((d < 0.02).sum()))
