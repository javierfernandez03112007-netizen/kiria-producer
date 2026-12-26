"""«Asiento trasero 2 · El túnel» (la A) · ENTREGA: une los trozos de montar2A.py, pone los subtítulos y le pega el sonido → out/asiento_trasero_2A.mp4
    /opt/vis/bin/python entrega2A.py            |  --fotos  (prueba de los subtítulos sobre las fotos de out/cap2A/fotos)"""
import glob, json, os, subprocess, sys
import cv2
import numpy as np
RAIZ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, RAIZ)
from entrega import Rotulos, Y_AB, Y_AR
O = os.path.join(RAIZ, 'out', 'cap2A'); D = json.load(open(os.path.join(RAIZ, 'out', 'linea2A.json'))); FPS, N = D['fps'], D['n']; W, H = 1080, 1920
LIN = D['frases']                                          # las 33 frases con el tiempo de cada palabra, ya en el reloj del vídeo
CLAVE = {1: ['cinturón'], 2: ['solo'], 3: ['seguir'], 4: ['Todos'], 5: ['túnel'], 6: ['llover'], 7: ['goteando'], 8: ['espejo'], 9: ['luz'], 10: ['Nadie'], 11: ['otra'], 12: ['Nadie'], 13: ['tercera', 'cristal'], 14: ['empañado'], 15: ['dentro'], 16: ['huellas'], 17: ['descalzos'],
         18: ['vista'], 19: ['pantalla'], 20: ['dibuja', 've'], 21: ['líneas', 'coches', 'personas'], 22: ['una'], 23: ['pie'], 24: ['túnel'], 25: ['detrás'], 26: ['noventa'], 27: ['atrás'], 28: ['no'], 29: ['metro'], 30: ['solo'], 31: ['arriba'], 32: ['detrás'], 33: ['dentro']}
ARRIBA = set(json.loads(os.environ.get('ARRIBA', '[7]')))  # las gotas y el charco están abajo: el subtítulo, arriba


def hacer():
    r = {}
    for y, cual in ((Y_AB, lambda k: k not in ARRIBA), (Y_AR, lambda k: k in ARRIBA)):
        li, cl = [], {}
        for k, l in enumerate(LIN, 1):
            if cual(k): li.append(l); cl[len(li)] = [q.lower() for q in CLAVE.get(k, [])]
        if li: r[y] = Rotulos(li, cl, {}, y=130, size=96, maxw=930, max_words=4, max_chars=19, style='caja', stroke=8, face='impact', seguido=True)
    ini = sorted(c['t0'] for s in r.values() for c in s.chunks)
    for s in r.values():                                    # nunca dos a la vez, y la pregunta se ve limpia
        for c in s.chunks: c['t1'] = min([c['t1'], D['preg_t'] - .10] + [t for t in ini if t > c['t0'] + .01])
    return r
SUB = hacer()


def subtitular(im, t):
    for y, s in SUB.items():
        if any(c['t0'] <= t < c['t1'] for c in s.chunks): b = im[y - 130:y + 270].astype(np.float32) / 255; s.draw(b, t); im[y - 130:y + 270] = (b * 255 + .5).clip(0, 255).astype(np.uint8)
    return im


def main(sal=os.path.join(RAIZ, 'out', 'asiento_trasero_2A.mp4'), crf='18'):
    esp = [os.path.join(O, 'trozos', f'{i:05d}.mp4') for i in range(0, N, 30)]; falta = [os.path.basename(e) for e in esp if not os.path.exists(e)]; assert not falta, f'faltan trozos: {falta}'
    li = os.path.join(O, 'trozos', 'lista.txt'); open(li, 'w').write(''.join(f"file '{e}'\n" for e in esp)); e = subprocess.Popen(['ffmpeg', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', li, '-vf', 'scale=in_color_matrix=bt709:in_range=tv', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    s = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', os.path.join(O, 'sonido.wav'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-maxrate', '10500k', '-bufsize', '21M', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', sal], stdin=subprocess.PIPE); n = 0
    while True:
        b = e.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        s.stdin.write(subtitular(np.frombuffer(b, np.uint8).reshape(H, W, 3).copy(), n / FPS).tobytes()); n += 1
    s.stdin.close(); s.wait(); assert n == N, (n, N); print(f'{n} fotogramas → {sal}', os.path.getsize(sal) // 1000000, 'MB')


if __name__ == '__main__':
    if '--fotos' in sys.argv:
        for a in glob.glob(os.path.join(O, 'fotos', '?????.jpg')): f = int(os.path.basename(a)[:5]); cv2.imwrite(a[:-4] + '_sub.jpg', subtitular(cv2.imread(a), f / FPS), [1, 93])
    elif '--ensayo' in sys.argv: main(os.path.join(O, 'ensayo.mp4'), '24')
    else: main()
