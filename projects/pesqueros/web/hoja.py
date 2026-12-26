"""/opt/vis/bin/python web/hoja.py <salida.png> <columnas> <escala> imagen1 imagen2 …: junta imágenes en una hoja para revisarlas de un vistazo"""
import cv2, numpy as np, sys
sal, col, esc, *R = sys.argv[1:]; col = int(col); I = [cv2.imread(r) for r in R]; falta = [r for r, i in zip(R, I) if i is None]; print('faltan', falta) if falta else None
I = [cv2.resize(i, None, fx=float(esc), fy=float(esc), interpolation=cv2.INTER_AREA) for i in I if i is not None]; h, w = max(i.shape[0] for i in I), max(i.shape[1] for i in I)
I = [cv2.copyMakeBorder(i, 0, h - i.shape[0], 0, w - i.shape[1], cv2.BORDER_CONSTANT) for i in I]; I += [np.zeros((h, w, 3), np.uint8)] * (-len(I) % col); cv2.imwrite(sal, np.vstack([np.hstack(I[k:k + col]) for k in range(0, len(I), col)]))
