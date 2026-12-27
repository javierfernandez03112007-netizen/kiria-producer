# Busca TIRONES: algo que da un salto suelto en UN fotograma (un personaje que cambia de postura de golpe) aunque la cámara vaya suave.
# saltos.py mira el cuadro entero; esto lo parte en 4 × 7 casillas y compara el desplazamiento de cada una con el de sus vecinas en el tiempo.
#   python3 bomberados/plantillas/pregunta/tirones.py projects/<p> [desde] [hasta]     (sobre out/frames; ≈ 15 s un vídeo de 37 s)
# Sale también lo que tiene que saltar (letras que entran, un cartel que cae, una etiqueta que gira): mirar cada aviso con sus dos fotogramas.
# Lo típico cuando es un fallo: un módulo coloca al personaje en OTRO instante para preguntarle dónde estaba y no lo devuelve al suyo.
import sys, os
from multiprocessing import Pool
import cv2, numpy as np

R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
D = os.path.join(R, sys.argv[1], 'out/frames', 'f%05d.jpg')


def tramo(ab):
    cv2.setNumThreads(1)
    W, prev, H = cv2.createHanningWindow((135, 137), cv2.CV_32F), None, []
    for i in range(*ab):
        g = cv2.resize(cv2.imread(D % i, 0), (540, 960), interpolation=cv2.INTER_AREA).astype(np.float32)
        if prev is not None:
            r = []
            for y in range(7):
                for x in range(4):
                    s = np.s_[y * 137:y * 137 + 137, x * 135:x * 135 + 135]
                    (dx, dy), k = cv2.phaseCorrelate(prev[s], g[s], W)
                    r.append((dx * 2, dy * 2, k, prev[s].std()))
            H.append((i, r))
        prev = g
    return H


if __name__ == '__main__':
    n = len([f for f in os.listdir(os.path.dirname(D)) if f.endswith('.jpg')])
    a, b = int(sys.argv[2]) if len(sys.argv) > 2 else 0, int(sys.argv[3]) if len(sys.argv) > 3 else n
    c = np.linspace(a, b, 5).astype(int)
    with Pool(4) as p:
        H = dict(x for t in p.map(tramo, [(max(a, int(c[i]) - 1), int(c[i + 1])) for i in range(4)]) for x in t)
    I = sorted(H); A = np.array([H[i] for i in I]); avisos = 0
    for k in range(3, len(I) - 3):
        w = A[k - 3:k + 4, :, :2]; m = np.median(w, axis=0); d = np.hypot(*(A[k, :, :2] - m).T); v = np.hypot(*np.median(np.abs(w - m), axis=0).T)
        ok = np.where((A[k, :, 2] > 0.35) & (A[k, :, 3] > 14) & (d > 9) & (d > 4 * v + 6))[0]
        if len(ok) >= 2:
            avisos += 1
            print(f'fotograma {I[k]}  {I[k] / 60:.3f} s  ' + ' · '.join(f'columna {j % 4 + 1} fila {j // 4 + 1}: {d[j]:.0f} px' for j in ok[:6]))
    print(f'{avisos} avisos en {len(I) + 1} fotogramas')
