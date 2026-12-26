"""«Asiento trasero 2» · comprobaciones antes de entregar (con /opt/vis/bin/python):
    comprobar2.py saltos [f0 f1]    fotogramas que cambian de golpe (los de los intermitentes, 1,45 por segundo, son normales y se quitan) o casi parados
    comprobar2.py voz               frase a frase, energía entre 300 y 4000 Hz de cada pista contra la voz (por lo menos 5 dB por debajo)
    comprobar2.py huecos [paso]     parte de la imagen que ninguna vista quieta cubre
    comprobar2.py hoja sal.jpg [t0 t1 cuantos]   hoja de contactos del vídeo terminado"""
import json, os, subprocess, sys, wave
import numpy as np
RAIZ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, RAIZ); sys.dont_write_bytecode = True; O = os.path.join(RAIZ, 'out', 'cap2'); D = json.load(open(os.path.join(RAIZ, 'out', 'linea2.json'))); FPS, N = D['fps'], D['n']


def saltos(f0=0, f1=N):
    A = []; n = f0 - f0 % 30
    for i in range(n, f1, 30): b = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(O, 'trozos', f'{i:05d}.mp4'), '-vf', 'scale=135:240:flags=area', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout; A.append(np.frombuffer(b, np.uint8).reshape(-1, 240, 135))
    A = np.concatenate(A).astype(np.float32); d = np.abs(np.diff(A, axis=0)).mean((1, 2)); m = np.array([np.median(d[max(0, k - 4):k + 5]) for k in range(len(d))]); r = d / (m + .35); am = np.abs(np.diff(np.asarray(D['amb'], float))); inter = lambda f: am[max(0, f - 3):f + 2].max() > .08
    print('fotogramas', n, '–', n + len(A), '· cambio medio', d.mean().round(2)); print('saltos sin explicación:', [(n + int(k) + 1, round(float(d[k]), 1), round(float(r[k]), 1)) for k in np.nonzero((r > 1.9) & (d > 1.6))[0] if not inter(n + int(k) + 1)]); print('casi parados:', [n + int(k) + 1 for k in np.nonzero(d < .25)[0]][:40])


def voz():
    from scipy.signal import butter, sosfilt
    SR = 48000; so = butter(4, [300 / 24000, 4000 / 24000], 'band', output='sos'); K = ['terror', 'susurros', 'ambiente', 'musica', 'sucesos', 'ella', 'pantalla', 'rele']
    def lee(k): w = wave.open(os.path.join(O, 'pistas', k + '.wav')); return sosfilt(so, np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).mean(1) / 32768)
    X = {k: lee(k) for k in K}; v = lee('voz'); db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); print('frase  voz   ' + ' '.join(f'{k[:8]:>8s}' for k in K) + '     suma  margen')
    for i, f in enumerate(D['frases']):
        a, b = int(D['S'][i + 1] * SR), int(D['E'][i + 1] * SR); vo = db(v[a:b]); vo = vo if vo > -80 else -20.5; su = db(sum(X[k][a:b] for k in K)); print(f'{i + 1:3d} {vo:7.1f} ' + ' '.join(f'{db(X[k][a:b]):8.1f}' for k in K) + f' {su:8.1f} {vo - su:6.1f}' + ('  <<<' if vo - su < 5 else ''))


def huecos(paso=8):
    import montar2 as Q
    for p in Q.PL:
        if p['t'] == 'mov' or p['n'] not in Q.VISTAS: continue
        vs = [Q.quieta(n) for n in Q.VISTAS[p['n']]]; L = []
        for f in sorted(set(list(range(p['i0'], p['i1'], paso)) + [p['i1'] - 1])):
            ojo, B, fov = Q.postura(f); c = False
            for v in vs: mx, my, _ = v.mapa(ojo, B, fov, 0.); mx, my = mx[::16, ::16], my[::16, ::16]; c = c | ((mx >= 0) & (mx <= v.W - 1) & (my >= 0) & (my <= v.H - 1))
            L.append((f, round(float(1 - c.mean()), 3)))
        print(p['n'], p['i0'], p['i1'], '· peor (fotograma, parte sin cubrir):', max(L, key=lambda x: x[1]), '· con hueco:', sum(x[1] > 0 for x in L), 'de', len(L), flush=True)


def hoja(sal, t0=0., t1=N / FPS, cuantos=40):
    t0, t1, cuantos = float(t0), float(t1), int(cuantos); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t0), '-t', str(t1 - t0), '-i', os.path.join(RAIZ, 'out', 'asiento_trasero_2.mp4'), '-vf', f'fps={cuantos / (t1 - t0):.4f},scale=250:-1,tile=10x{-(-cuantos // 10)}', '-frames:v', '1', '-q:v', '3', sal], check=True); print(sal)


if __name__ == '__main__':
    a = sys.argv[1:]; dict(saltos=lambda *x: saltos(*map(int, x)), voz=voz, huecos=lambda *x: huecos(*map(int, x)), hoja=hoja)[a[0]](*a[1:])
