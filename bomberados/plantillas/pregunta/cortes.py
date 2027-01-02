# SALTOS Y ENLACE del mp4 terminado (≈ 15 s):   python3 bomberados/plantillas/pregunta/cortes.py projects/<p>/out/<p>.mp4
# diferencia entre fotogramas seguidos del mp4: los picos sueltos (un fotograma muy distinto de los de al lado) son saltos
import sys, subprocess, numpy as np
M = sys.argv[1]; w, h = 90, 160
p = subprocess.run(['ffmpeg', '-v', 'error', '-i', M, '-vf', f'scale={w}:{h}', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
a = np.frombuffer(p, np.uint8).reshape(-1, h, w).astype(np.float32); d = np.abs(a[1:] - a[:-1]).mean((1, 2)); m = np.array([np.median(d[max(0, i - 6):i + 7]) for i in range(len(d))]); r = d / (m + 0.6)
L = np.argsort(-r)[:8]; print(len(a), 'fotogramas; los mayores picos (s, diferencia, veces lo de alrededor):', [(round((i + 1) / 60, 2), round(float(d[i]), 1), round(float(r[i]), 1)) for i in L]); print('quieto (< 0,15) más de 0,2 s:', [round(i / 60, 2) for i in range(0, len(d) - 12, 12) if d[i:i + 12].max() < 0.15]); e = np.abs(a[0] - a[-1]).mean(); print('enlace final-principio', round(float(e), 2), 'frente a', round(float(d[-5:].mean()), 2))
