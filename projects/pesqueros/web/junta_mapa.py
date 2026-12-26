"""/opt/vis/bin/python web/junta_mapa.py <carpeta con mosaico m_{fila}_{columna}.png> <salida sin .jpg> [--papel pintado.jpg]
Junta el mosaico 4×4 del mapa en 4320×7680 y saca también sus tamaños _2 y _1 (2160 y 1080 de ancho). Con --papel lo convierte en mapa a tinta sobre papel, con la costa sacada del mapa pintado."""
import cv2, sys, numpy as np
d, sal = sys.argv[1:3]; I = np.vstack([np.hstack([cv2.imread(f'{d}/m_{f}_{c}.png') for c in range(4)]) for f in range(4)]); q = lambda n, i, k=95: cv2.imwrite(n, i, [cv2.IMWRITE_JPEG_QUALITY, k])
if '--papel' in sys.argv:
    B = cv2.resize(I, (2160, 3840), interpolation=cv2.INTER_AREA).astype(np.float32); P = cv2.resize(cv2.imread(sys.argv[sys.argv.index('--papel') + 1]), (2160, 3840), interpolation=cv2.INTER_AREA); g = B.max(2); f = cv2.GaussianBlur(cv2.dilate(g, np.ones((25, 25))), (0, 0), 20); a = np.clip((f - g) / (f - 70), 0, 1)[..., None]
    h = cv2.cvtColor(P, cv2.COLOR_BGR2HSV).astype(int); agua = ((h[..., 0] >= 84) & (h[..., 0] <= 140) & (h[..., 1] > 70)).astype(np.uint8); agua = cv2.morphologyEx(agua, cv2.MORPH_CLOSE, np.ones((9, 9))); n, l, st, _ = cv2.connectedComponentsWithStats(1 - agua); t = np.isin(l, [i for i in range(1, n) if st[i, 4] > 1500]).astype(np.uint8)
    t = cv2.morphologyEx(t, cv2.MORPH_CLOSE, np.ones((31, 31))); t = (cv2.GaussianBlur(t.astype(np.float32), (0, 0), 6) > .5).astype(np.uint8); c = cv2.GaussianBlur(cv2.morphologyEx(t, cv2.MORPH_GRADIENT, np.ones((5, 5))).astype(np.float32), (0, 0), .9)[..., None]; t = t[..., None]; tinta = np.array([92, 58, 42], np.float32)
    o = np.array([228, 246, 253], np.float32) * (1 - t) + np.array([214, 236, 246], np.float32) * t; o = o * (1 - c * .8) + tinta * c * .8; o = o * (1 - a) + tinta * a; yy, xx = np.mgrid[0:3840, 0:2160]; o *= (1 - .10 * np.clip(np.hypot((xx - 1080) / 1080, (yy - 1920) / 1920) - .55, 0, 1) ** 1.3)[..., None]; o = np.clip(o, 0, 255).astype(np.uint8)
    q(sal + '_2.jpg', o); q(sal + '_1.jpg', cv2.resize(o, (1080, 1920), interpolation=cv2.INTER_AREA))
else:
    q(sal + '.jpg', I, 93); [q(f'{sal}_{n}.jpg', cv2.resize(I, (w, w * 16 // 9), interpolation=cv2.INTER_AREA)) for n, w in (('2', 2160), ('1', 1080))]
