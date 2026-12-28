"""Las fotos que caen dentro del chip: recortes de nuestros propios vídeos y paisajes pintados aquí (nada de fuera) → out/tex/foto_NN.jpg.   /opt/vis/bin/python fotos.py"""
import os, subprocess, cv2, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); P = R + '/..'; T = R + '/out/tex'; r = np.random.default_rng(3); n = 0
def sale(a, luz=1.):
    global n
    h, w = a.shape[:2]; k = 384 / min(h, w * 1.); a = cv2.resize(a, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA).astype(np.float32); h, w = a.shape[:2]; a = a[(h - 384) // 2:, (w - 384) // 2:][:384, :384] * luz; cv2.imwrite(f'{T}/foto_{n:02d}.jpg', np.clip(a, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92]); n += 1
def video(v, t, y, l=1.):
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', f'{P}/{v}', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout, np.uint8).reshape(1920, 1080, 3); sale(a[y:y + 1080], l)
video('peluche/out/peluche.mp4', 7, 640, 1.35); video('peluche/out/peluche.mp4', 49, 700, 1.4); video('peluche/out/peluche.mp4', 57, 700, 1.2); video('peluche/out/peluche.mp4', 52, 800, 1.25)
def raw(v, f, y0, y1, l=1.): a = cv2.imread(f'{P}/{v}/out/frames/f{f:05d}.jpg'); h = a.shape[0]; sale(a[int(h * y0):int(h * y1)], l)
raw('molino', 3060, .28, .86, 1.3); raw('molino', 2340, .25, .8, 1.3); raw('carretera', 3600, .32, .88); raw('carretera', 240, .3, .86)
for f in ('3_regiones/3_islas_del_paraiso.png', '3_regiones/2_mar_del_norte.png', '4_barcos/02_velero.png', '4_barcos/10_crucero.png', 'primera_imagen_puerto_mayor.png'): a = cv2.imread(f'{P}/pesqueros/out/{f}')[..., :3]; h, w = a.shape[:2]; m = min(h, w); sale(a[(h - m) // 2 + int(.06 * (h - m)):, (w - m) // 2:][:m, :m])
S = 384; X, Y = np.meshgrid(np.linspace(-1, 1, S), np.linspace(-1, 1, S))
def rgb(a): return (np.clip(a, 0, 1)[..., ::-1] * 255).astype(np.uint8)
def mezcla(a, b, t): return np.array(a) * (1 - t[..., None]) + np.array(b) * t[..., None]
# atardecer en el mar
c = mezcla((.98, .55, .25), (.35, .16, .42), np.clip(-Y * .9, 0, 1)); d = np.hypot(X, Y + .08); c = c + np.array([1., .8, .45]) * np.exp(-(d / .55) ** 2)[..., None] * .7; c = np.where((d < .24)[..., None], np.array([1., .93, .70]), c); mar = mezcla((.55, .24, .30), (.07, .08, .20), np.clip((Y - .12) * 1.3, 0, 1)); br = np.exp(-(X / (.10 + .35 * np.clip(Y - .12, 0, 1))) ** 2) * (np.sin(Y * 90 + 3 * np.sin(X * 9)) > .1); mar = mar + np.array([1., .7, .35]) * br[..., None] * .8; sale(rgb(np.where((Y > .12)[..., None], mar, c)))
# montañas nevadas
c = mezcla((.75, .88, .98), (.18, .42, .78), np.clip(.4 - Y * .7, 0, 1))
for i, (b, a, s) in enumerate([(-.05, .42, 1.7), (.25, .34, 2.6), (.55, .22, 4.)]):
    y = b - a * (np.abs(np.sin(X * s + i * 1.7)) ** .8) + .035 * np.interp(X[0], np.linspace(-1, 1, 60), r.normal(0, 1, 60))[None, :]; k = Y > y; nieve = (Y < y + .16 - .05 * i + .05 * np.sin(X * 40)) & (i < 2); q = np.array([(.42, .50, .62), (.26, .36, .44), (.10, .26, .20)][i]); c = np.where(k[..., None], np.where(nieve[..., None], np.array([.95, .97, 1.]), q * (1 - .25 * np.clip(Y - y, 0, 1))[..., None]), c)
sale(rgb(c))
# luna llena
c = np.zeros((S, S, 3)) + np.array([.015, .02, .05]); c[r.random((S, S)) > .997] = .8; d = np.hypot(X - .05, Y); q = cv2.GaussianBlur(r.normal(0, 1, (S, S)).astype(np.float32), (0, 0), 14); q = q / q.std(); m = .80 + .10 * q - .16 * (q < -.5); c = np.where((d < .62)[..., None], (m * np.sqrt(np.clip(1 - (d / .66) ** 2, .15, 1)))[..., None] * np.array([1., .97, .90]), c); sale(rgb(c))
print(n, 'fotos'); L = [cv2.resize(cv2.imread(f'{T}/foto_{i:02d}.jpg'), (180, 180)) for i in range(n)]; L += [L[0] * 0] * (-n % 8); cv2.imwrite('/tmp/claude-0/s/680080819533/scratchpad/dm/fotos.png', np.vstack([np.hstack(L[i:i + 8]) for i in range(0, len(L), 8)]))
