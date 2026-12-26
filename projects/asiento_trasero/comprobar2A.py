"""«Asiento trasero 2 · El túnel» · comprobaciones antes de entregar (con /opt/vis/bin/python):
    comprobar2A.py saltos [f0 f1]   fotogramas que cambian de golpe (los focos del túnel, la boca y el clic están explicados y se quitan) o casi parados
    comprobar2A.py negro [f0 f1]    partes de la imagen que se quedan en negro unos fotogramas y vuelven
    comprobar2A.py voz              frase a frase, energía entre 300 y 4000 Hz de cada pista contra la voz (por lo menos 5 dB por debajo)
    comprobar2A.py hoja vídeo sal.jpg [t0 t1 cuantos]   hoja de contactos"""
import json, os, subprocess, sys, wave
import numpy as np
RAIZ = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(RAIZ, 'out', 'cap2A'); D = json.load(open(os.path.join(RAIZ, 'out', 'linea2A.json'))); FPS, N = D['fps'], D['n']


def saltos(f0=0, f1=N):
    A = []; n = f0 - f0 % 30
    for i in range(n, f1, 30): b = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(O, 'trozos', f'{i:05d}.mp4'), '-vf', 'scale=135:240:flags=area', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout; A.append(np.frombuffer(b, np.uint8).reshape(-1, 240, 135))
    A = np.concatenate(A).astype(np.float32); d = np.abs(np.diff(A, axis=0)).mean((1, 2)); m = np.array([np.median(d[max(0, k - 4):k + 5]) for k in range(len(d))]); r = d / (m + .35); q = np.abs(np.diff(A.mean((1, 2)), prepend=A[0].mean()))[1:]
    print('fotogramas', n, '–', n + len(A), '· cambio medio', d.mean().round(2)); print('saltos (fotograma, cambio, veces lo normal, cuánto es solo de luz):', [(n + int(k) + 1, round(float(d[k]), 1), round(float(r[k]), 1), round(float(q[k] / d[k]), 2)) for k in np.nonzero((r > 1.9) & (d > 1.6))[0]]); print('casi parados:', [n + int(k) + 1 for k in np.nonzero(d < .25)[0]][:60])


def negro(f0=0, f1=N):
    """Un trozo de la imagen que se queda en negro unos fotogramas y vuelve (así se escapó el espejo que daba la vuelta larga): bloques que caen a negro y a los pocos fotogramas ya no lo están."""
    A = []; n = f0 - f0 % 30
    for i in range(n, f1, 30): b = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(O, 'trozos', f'{i:05d}.mp4'), '-vf', 'scale=18:32:flags=area', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout; A.append(np.frombuffer(b, np.uint8).reshape(-1, 32, 18))
    A = np.concatenate(A).astype(np.float32); o = []
    for k in range(len(A)):
        a, b = A[max(0, k - 9):max(1, k - 1)].max(0), A[k + 2:k + 10].max(0) if k + 2 < len(A) else A[k]; o.append(float(((A[k] < 5) & (a > 16) & (b > 16)).mean()))
    print('fotogramas', n, '–', n + len(A), '· negros de paso (fotograma, parte de la imagen):', [(n + k, round(v, 2)) for k, v in enumerate(o) if v > .06])


def voz():
    from scipy.signal import butter, sosfilt
    SR = 48000; so = butter(4, [300 / 24000, 4000 / 24000], 'band', output='sos'); K = ['terror', 'susurros', 'lluvia', 'tunel', 'musica', 'sucesos', 'goteo', 'focos', 'pantalla', 'ella']
    def lee(k): w = wave.open(os.path.join(O, 'pistas', k + '.wav')); return sosfilt(so, np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).mean(1) / 32768)
    X = {k: lee(k) for k in K}; v = lee('voz'); db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); print('frase  voz   ' + ' '.join(f'{k[:8]:>8s}' for k in K) + '     suma  margen')
    for i, f in enumerate(D['frases']):
        a, b = int(D['S'][i + 1] * SR), int(D['E'][i + 1] * SR); vo = db(v[a:b]); vo = vo if vo > -80 else -20.5; su = db(sum(X[k][a:b] for k in K)); print(f'{i + 1:3d} {vo:7.1f} ' + ' '.join(f'{db(X[k][a:b]):8.1f}' for k in K) + f' {su:8.1f} {vo - su:6.1f}' + ('  <<<' if vo - su < 5 else ''))


def hoja(vid, sal, t0=0., t1=N / FPS, cuantos=40):
    t0, t1, cuantos = float(t0), float(t1), int(cuantos); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t0), '-t', str(t1 - t0), '-i', vid, '-vf', f'fps={cuantos / (t1 - t0):.4f},scale=250:-1,tile=10x{-(-cuantos // 10)}', '-frames:v', '1', '-q:v', '3', sal], check=True); print(sal)


if __name__ == '__main__':
    a = sys.argv[1:]; dict(saltos=lambda *x: saltos(*map(int, x)), negro=lambda *x: negro(*map(int, x)), voz=voz, hoja=hoja)[a[0]](*a[1:])
