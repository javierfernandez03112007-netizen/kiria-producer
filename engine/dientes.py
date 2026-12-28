"""Busca fotogramas «construidos» (engine/intermedios.py) con bordes dentados, puntitos o restos: un trozo que tiene mucho más detalle fino que ese mismo sitio en los fotogramas buenos de alrededor.
    /opt/vis/bin/python engine/dientes.py carpeta_de_partes out/pel   →  compara cada construido con los DIBUJADOS que lo rodean (lo bueno: ve también los fallos que duran varios fotogramas seguidos)
    /opt/vis/bin/python engine/dientes.py out/video.mp4 | carpeta_de_partes   →  sin saber cuáles son dibujados: compara con el de antes y el de después
Saca fotograma, segundo, nota y sitio (x, y en 1080×1920) y una hoja con los peores en /tmp o donde diga HOJA=… (VER=cuántos). No lo pases por «head»: se corta antes de escribir la hoja."""
import cv2, glob, numpy as np, os, sys
from concurrent.futures import ProcessPoolExecutor


def lee(ruta):
    if os.path.isdir(ruta):
        for p in sorted(glob.glob(ruta + '/?????_?????.mp4')):
            a = int(os.path.basename(p)[:5]); c = cv2.VideoCapture(p)
            while True:
                ok, y = c.read()
                if not ok: break
                yield a, y; a += 1
    else:
        c = cv2.VideoCapture(ruta); a = 0
        while True:
            ok, y = c.read()
            if not ok: break
            yield a, y; a += 1


def fino(y, B=48):
    """Detalle fino por bloques (sin contar la franja de subtítulos)."""
    g = cv2.cvtColor(y, cv2.COLOR_BGR2GRAY).astype(np.float32); l = np.abs(cv2.Laplacian(g, cv2.CV_32F, ksize=1)); l[230:440] = 0; h, w = g.shape; l = np.minimum(l, 60)
    return cv2.resize(l, (w // B, h // B), interpolation=cv2.INTER_AREA)


def _parte(p):
    a = int(os.path.basename(p)[:5]); c = cv2.VideoCapture(p); L = []; cv2.setNumThreads(1)
    while True:
        ok, y = c.read()
        if not ok: return L
        L.append((a, fino(y, 24))); a += 1


def uno(ruta, f):
    for p in glob.glob(ruta + '/?????_?????.mp4'):
        a, b = int(os.path.basename(p)[:5]), int(os.path.basename(p)[6:11])
        if a <= f < b:
            c = cv2.VideoCapture(p); [c.grab() for _ in range(f - a)]; return c.read()[1]


def contra_dibujados(ruta, pel):
    B = 24; D = sorted({int(os.path.basename(p)[:5]) for p in glob.glob(pel + '/*/?????.pel')}); K = np.ones((5, 5), np.uint8)
    with ProcessPoolExecutor(int(os.environ.get('N', 3))) as e: F = dict(q for L in e.map(_parte, sorted(glob.glob(ruta + '/?????_?????.mp4'))) for q in L)
    V = []; d_ = np.array(D)
    for f in sorted(F):
        k = np.searchsorted(d_, f)
        if k >= len(d_) or d_[k] == f or k == 0 or d_[k - 1] not in F or d_[k] not in F: continue
        d = F[f] - 1.3 * cv2.dilate(np.maximum(F[int(d_[k - 1])], F[int(d_[k])]), K) - .9; d = np.maximum(d, 0); s = float(np.sort(d.ravel())[-10:].sum())
        if s > 3: j, i = np.unravel_index(d.argmax(), d.shape); V.append((s, f, i * B + B // 2, j * B + B // 2))
    V.sort(key=lambda v: -v[0]); n = int(os.environ.get('VER', 36)); print(len(V), 'sospechosos de', len(F) - len(D), 'construidos'); print('todos:', ' '.join(str(v[1]) for v in sorted(V, key=lambda v: v[1]))); L = []
    for s, f, x, y in V[:n]:
        print(f'{f} ({f / 30:.2f} s) nota {s:.1f} en {x},{y}'); im = uno(ruta, f); a, b = min(max(x - 180, 0), 720), min(max(y - 180, 0), 1560); q = im[b:b + 360, a:a + 360].copy(); cv2.putText(q, f'{f}  {s:.0f}', (6, 26), cv2.FONT_HERSHEY_SIMPLEX, .8, (0, 255, 255), 2); L.append(q)
    if L:
        while len(L) % 9: L.append(np.zeros_like(L[0]))
        cv2.imwrite(os.environ.get('HOJA', '/tmp/dientes.jpg'), np.vstack([np.hstack(L[i:i + 9]) for i in range(0, len(L), 9)]), [cv2.IMWRITE_JPEG_QUALITY, 88])


if __name__ == '__main__':
    if len(sys.argv) > 2: contra_dibujados(*sys.argv[1:3]); sys.exit()
    B = 48; V = []; ant = []; hist = {}
    for f, y in lee(sys.argv[1]):
        ant.append((f, fino(y, B))); hist[f] = y; hist.pop(f - 3, None)
        if len(ant) > 3: ant.pop(0)
        if len(ant) == 3 and ant[2][0] - ant[0][0] == 2:
            m = np.maximum(ant[0][1], ant[2][1]); d = ant[1][1] - 1.35 * m - 1.2; d = np.maximum(d, 0); s = float(np.sort(d.ravel())[-6:].sum())          # los 6 peores bloques
            if s > 2.5: j, i = np.unravel_index(d.argmax(), d.shape); V.append((s, ant[1][0], i * B + B // 2, j * B + B // 2, hist[ant[1][0]].copy()))
    V.sort(key=lambda v: -v[0]); print(len(V), 'sospechosos'); [print(f'{f} ({f / 30:.2f} s) nota {s:.1f} en {x},{y}') for s, f, x, y, _ in V[:40]]
    if V:
        L = []
        for s, f, x, y, im in V[:24]: a, b = min(max(x - 200, 0), 680), min(max(y - 200, 0), 1520); q = im[b:b + 400, a:a + 400].copy(); cv2.putText(q, f'{f}  {s:.0f}', (6, 26), cv2.FONT_HERSHEY_SIMPLEX, .8, (0, 255, 255), 2); L.append(q)
        while len(L) % 6: L.append(np.zeros_like(L[0]))
        cv2.imwrite(os.environ.get('HOJA', '/tmp/dientes.jpg'), np.vstack([np.hstack(L[i:i + 6]) for i in range(0, len(L), 6)]), [cv2.IMWRITE_JPEG_QUALITY, 88])
