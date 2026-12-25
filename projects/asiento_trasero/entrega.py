"""«Asiento trasero» · ENTREGA: une los trozos de montar.py, pone subtítulos y cartela final y le pega el sonido → out/asiento_trasero_1.mp4
    /opt/vis/bin/python entrega.py            |  --fotos t1 t2 …  (prueba de subtítulos sobre las fotos de montar.py)"""
import glob, json, math, os, subprocess, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw
RAIZ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(RAIZ, '..', '..')); sys.path.insert(0, RAIZ)
from engine.fin_draw import paste, prog, eback, clamp, font
from engine.subs import Subs, word_sprite, norm
import pantallas as PT
D = json.load(open(os.path.join(RAIZ, 'out', 'linea.json'))); FPS, N, T0 = D['fps'], D['n'], D['T0']; W, H = 1080, 1920; FC = int(round(D['corte'] * FPS))
LIN = json.load(open(os.path.join(RAIZ, 'tiempos_cap1.json')))
for l in LIN:
    for q in [l] + l['words']: q['start'] += T0; q['end'] += T0
CLAVE = {1: ['solo'], 2: ['no'], 5: ['espejo'], 6: ['todos'], 7: ['nadie'], 8: ['madrugada'], 9: ['llueve'], 10: ['veinte', 'minutos'], 11: ['fallo'], 12: ['radio'], 13: ['pitido'], 14: ['sube'], 15: ['mirar'], 16: ['vacío'], 17: ['hundido'], 18: ['alguien'], 19: ['no', 'te', 'gires'],
         20: ['volante'], 21: ['carretera'], 22: ['calla'], 23: ['solo'], 24: ['nada'], 25: ['lluvia'], 26: ['desliza'], 27: ['despacio'], 28: ['detrás'], 29: ['cinturón']}
CALLADAS = {3, 4}                                          # lo dice la pantalla del coche: sin subtítulo
ARRIBA = {6, 7, 16, 18}                                    # dentro del espejo lo importante está abajo (cojín y broche): el subtítulo, arriba
MEDIO = {17, 26, 27, 28}                                   # con Lucía en el espejo: a media altura, sobre su pelo (ni la cara ni la mano con el cinturón)
Y_AB, Y_AR, Y_ME = 1430, 300, 1010; ROJO = np.array([.075, .070, .80], np.float32)   # BGR


class Rotulos(Subs):
    """Impact blanco; la palabra clave, dentro de una caja roja."""
    def draw(s, img, t, alpha=1.):
        c = next((c for c in s.chunks if c['t0'] <= t < c['t1']), None)
        if c is None: return
        fade = 1. if c.get('seguida') else 1 - prog(t, c['t1'] - .12, .12); it = s.layout(c['words']); kk = [i for i in it if i[0]['key'] and t >= i[0]['start'] - .05]
        if kk:
            for y in sorted({i[2] for i in kk}):
                r = [i for i in kk if i[2] == y]; u = eback(prog(t, r[0][0]['start'] - .05, .20)); x0, x1 = min(i[1] for i in r) - 20, max(i[1] + i[3] for i in r) + 20; y0, y1 = y - s.size * .56, y + s.size * .56; cx, cy, hw, hh = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 * (.8 + .2 * u), (y1 - y0) / 2 * (.8 + .2 * u); m = np.zeros(img.shape[:2], np.uint8); q = 10
                a, b, d, e = int(cx - hw), int(cy - hh), int(cx + hw), int(cy + hh); cv2.rectangle(m, (a + q, b), (d - q, e), 255, -1, cv2.LINE_AA); cv2.rectangle(m, (a, b + q), (d, e - q), 255, -1, cv2.LINE_AA)
                for px, py in ((a + q, b + q), (d - q, b + q), (a + q, e - q), (d - q, e - q)): cv2.circle(m, (px, py), q, 255, -1, cv2.LINE_AA)
                f = m.astype(np.float32) / 255; so = cv2.GaussianBlur(f, (0, 0), 14) * .45 * alpha * fade; img *= 1 - so[..., None] * (1 - f[..., None]); f = f[..., None] * alpha * fade * clamp(u * 1.5); img *= 1 - f; img += ROJO * f
        for j, (w, x, y, wid, ew) in enumerate(it):
            if t < w['start'] - .05 and not (j == 0 and c.get('entra_seguida')): continue
            p = prog(t, w['start'] - .05, .16); rgb, a, pad = word_sprite(w['w'], s.size, 4 if w['key'] else s.stroke, None, s.face); paste(img, (rgb, a), x + wid / 2, y, alpha * fade * (1. if j == 0 and c.get('entra_seguida') else clamp(p * 2.5)), scale=.74 + .26 * eback(p))


def hacer():
    r = {}
    for y, cual in ((Y_AB, lambda k: k not in ARRIBA | MEDIO), (Y_AR, lambda k: k in ARRIBA), (Y_ME, lambda k: k in MEDIO)):
        li, cl = [], {}
        for k, l in enumerate(LIN, 1):
            if k in CALLADAS or not cual(k): continue
            ws = [dict(w) for w in l['words']]
            if k == 8: ws = ws[-3:]                        # «son las tres y nueve» ya lo dice el reloj del coche: solo «de la madrugada»
            li.append(dict(l, words=ws)); cl[len(li)] = CLAVE.get(k, [])
        r[y] = Rotulos(li, cl, {}, y=130, size=96, maxw=930, max_words=4, max_chars=19, style='caja', stroke=8, face='impact', seguido=True)
    # un subtítulo no puede seguir puesto cuando entra el siguiente en la otra posición
    ini = sorted(c['t0'] for s in r.values() for c in s.chunks)
    for s in r.values():
        for c in s.chunks: c['t1'] = min([c['t1']] + [t for t in ini if t > c['t0'] + .01]); c['t1'] = min(c['t1'], D['corte'])
        for c in s.chunks:
            if c['words'][-1]['end'] > D['clic'] - 1.6 and c['words'][-1]['end'] < D['clic']: c['t1'] = min(c['t1'], D['clic'] - .22)      # el clic se ve limpio
    return r
SUB = hacer()


def subtitular(im, t):
    """im: BGR uint8 (se cambia aquí mismo)."""
    for y, s in SUB.items():
        if any(c['t0'] <= t < c['t1'] for c in s.chunks): b = im[y - 130:y + 270].astype(np.float32) / 255; s.draw(b, t); im[y - 130:y + 270] = (b * 255 + .5).clip(0, 255).astype(np.uint8)
    return im


def cartela(t):
    """Negro, el testigo rojo que pita una vez y «1 de 5 · mañana, a la misma hora»."""
    d = t - D['corte']; im = Image.new('RGB', (W, H), (0, 0, 0)); q = ImageDraw.Draw(im); PT.icono_cinturon(q, W // 2, 770, 210, (255, 48, 38)); a = np.asarray(im, np.float32) / 255; pu = min(1, max(0, (d - .10) / .03)) * min(1, max(.16, 1 - (d - .45) / .25)); g = cv2.resize(cv2.GaussianBlur(cv2.resize(a, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), (0, 0), 9), (W, H)); o = (a + g * .9) * pu
    im = Image.new('RGB', (W, H), (0, 0, 0)); q = ImageDraw.Draw(im); q.text((W // 2, 1010), '1 de 5', font=font('impact', 150), fill=(255, 255, 255), anchor='mm'); q.text((W // 2, 1140), 'Mañana, a la misma hora', font=font('impact', 74), fill=(255, 62, 50), anchor='mm'); o = o + np.asarray(im, np.float32) / 255 * min(1, max(0, (d - .16) / .14)); r = np.random.default_rng(int(t * 1000)); return ((o + r.normal(0, .006, (H, W, 1))).clip(0, 1)[..., ::-1] * 255 + .5).astype(np.uint8)


def main():
    tr = sorted(glob.glob(os.path.join(RAIZ, 'out', 'trozos', '?????.mp4'))); esp = [os.path.join(RAIZ, 'out', 'trozos', f'{i:05d}.mp4') for i in range(0, FC, 30)]; falta = [os.path.basename(e) for e in esp if e not in tr]; assert not falta, f'faltan trozos: {falta}'
    li = os.path.join(RAIZ, 'out', 'trozos', 'lista.txt'); open(li, 'w').write(''.join(f"file '{e}'\n" for e in esp)); sal = os.path.join(RAIZ, 'out', 'asiento_trasero_1.mp4')
    e = subprocess.Popen(['ffmpeg', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', li, '-vf', 'scale=in_color_matrix=bt709:in_range=tv', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    s = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', os.path.join(RAIZ, 'out', 'sonido.wav'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '10500k', '-bufsize', '21M', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', sal], stdin=subprocess.PIPE); n = 0
    while True:
        b = e.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        s.stdin.write(subtitular(np.frombuffer(b, np.uint8).reshape(H, W, 3).copy(), n / FPS).tobytes()); n += 1
    for f in range(n, N): s.stdin.write(cartela(f / FPS).tobytes())
    s.stdin.close(); s.wait(); print(f'{n} fotogramas + cartela {N - n} → {sal}', os.path.getsize(sal) // 1000000, 'MB')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--fotos':
        d = os.path.join(RAIZ, 'out', 'fotos')
        for t in map(float, sys.argv[2:]):
            f = int(round(t * FPS)); im = cartela(f / FPS) if t >= D['corte'] else subtitular(cv2.imread(os.path.join(d, f'{f:05d}.jpg')), f / FPS); cv2.imwrite(os.path.join(d, f'{f:05d}.jpg'), im, [1, 93])
    else: main()
