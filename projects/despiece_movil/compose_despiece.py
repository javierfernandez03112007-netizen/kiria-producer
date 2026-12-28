"""Montaje de «La pieza más cara»: fotogramas dibujados en 3D (out/pel, cola.py) → intermedios → revelado de cine + destellos + sacudidas + subtítulos en inglés + sonido.
    /opt/vis/bin/python compose_despiece.py --pel [escena …]    → out/despiece.mp4 (con escenas: solo esas partes)
    /opt/vis/bin/python compose_despiece.py --parche [solo [escena …]] → rehace en lo ya montado SOLO los fotogramas que dependen de dibujos más nuevos que su parte (segundos en vez de minutos) y une («solo» = sin unir)
    /opt/vis/bin/python compose_despiece.py --foto 0.5,3.2      → out/foto_*.jpg (fotogramas finales sueltos)"""
import bisect, glob, json, math, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(R, '../..'); sys.path[:0] = [RAIZ, os.path.join(R, 'blender')]
from engine.intermedios import Toma
from engine.revelado import resplandor, destello, agx, vineta, amplia, grano
from engine.subs import Subs, norm
from engine.fin_draw import hex_bgr
from plan import TOMAS, FPS, TOTAL, DUR, N as TN
W, H = 1080, 1920; O = os.path.join(R, 'out'); cv2.setNumThreads(1)
AMBAR, ROJO, BLANCO = '#FFC44D', '#FF4A3D', '#FFFFFF'
# palabras en color (en minúsculas)
CLAVE = {w: AMBAR for w in 'one more all cheap memory app photo apart chips paper billions buckets full empty zero fifth ai cabinet 6,000 6000 battery'.split()} | {w: ROJO for w in ('half', 'swallowing', '2028')}
SOLO = {'one': {0, 1, 3}, 'more': {0, 1}}                                             # «one» solo se colorea en estas apariciones
# lo que se lee: el guion tal cual, repartido en trozos (| = cambia el trozo)
TEXTO = """One of | these pieces | costs more than | all the others… | put together.
And this is a | cheap phone.
Not the screen.
Not the cameras.
Not even | the processor.
It's | this one.
The size of | a fingernail.
The memory.
Every app | you open…
every photo | you take…
lives in here.
Take it apart:
chips, | stacked like | sheets of paper.
And in | each one, | billions of | tiny buckets.
Full | or empty.
One | or zero.
A year ago, | it was a fifth | of the cost.
Today…
it's more than | half.
Why?
Because AI is | swallowing it.
One AI cabinet | can hold as | much memory as | 6,000 phones.
And analysts | see no relief | until late | 2028.
So before | you buy a | new phone…
give yours a | new battery.
Send this to | someone who's | about to | buy one."""
def lineas():
    """Cada trozo de TEXTO con la hora de cada palabra (las que oyó el reconocedor, una a una)."""
    A = json.load(open(f'{R}/assets/asr.json')); i = 0; LN, K, V = [], {}, {}
    for j, tr in enumerate(re.split(r'[|\n]', TEXTO), 1):
        ws = []; K[j] = {}
        for w in tr.split():
            q = A[i]; assert norm(q['w']) == norm(w), (i, q['w'], w); t0 = TN(q['start'] + .001); ws.append(dict(w=w, start=round(t0, 3), end=round(t0 + q['end'] - q['start'], 3))); c = norm(w); i += 1; V.setdefault(c, 0)
            if c in CLAVE and (c not in SOLO or V[c] in SOLO[c]): K[j][c] = CLAVE[c]
            V[c] += 1
        LN.append(dict(text=' '.join(w['w'] for w in ws), start=ws[0]['start'], end=ws[-1]['end'], words=ws))
    assert i == len(A), (i, len(A)); return LN, K
_S = {}
def subs(w):
    if w not in _S: L, K = lineas(); _S[w] = Subs(L, K, {}, y=330, size=96, style='accent', accent=hex_bgr(AMBAR), stroke=8, face='impact', max_words=9, max_chars=60, seguido=True)
    return _S[w]


EXPO = {k: .9 for k in TOMAS}
# (segundo, píxeles a 1080): la cámara acusa el golpe
GOLPE = [(-.16, 10), (3.98, 4), (5.55, 3), (13.38, 4), (20.55, 6), (29.42, 5), (35.80, 22), (41.02, 3), (41.14, 3), (41.30, 6), (46.02, 5), (46.16, 5), (46.32, 6), (46.50, 6), (46.72, 5), (51.42, 6), (52.97, 5), (53.56, 5), (56.24, 10)]
def sacude(t):
    x = y = 0.
    for i, (a, k) in enumerate(GOLPE):
        d = t - a
        if 0 <= d < .45: e = k * math.exp(-d / .085); x += e * math.sin(d * 88 + i * 2.1); y += e * math.cos(d * 73 + i * 1.3)
    return x, y
def sm(a, b, t): u = min(1, max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u)
# empalmes: el primer fotograma de una escena sale con el color y el desenfoque del último de la anterior, y se le pasa enseguida
COLOR = [(25.30, .24, (.10, .10, .10)), (31.70, .35, (1.197, 1.147, 1.12))]; VELO = []; BORRA = []          # medido a los dos lados: el fondo de los vasitos nace de lo oscuro; los puntos de luz, un 15 % más vivos antes que después
def empalme(x, t):
    for a, d, c in COLOR:
        if a <= t < a + d: x = x * (1 + (np.array(c, np.float32) - 1) * (1 - sm(a, a + d, t)))
    for a, d, s in BORRA:
        if a <= t < a + d: x = cv2.GaussianBlur(x, (0, 0), max(.3, s * x.shape[1] / 1080 * (1 - sm(a, a + d, t))))
    for a, d, c in VELO:
        if a <= t < a + d: x = x + np.array(c, np.float32) * (1 - sm(a, a + d, t)) ** 2
    if 31.69 < t < 31.98:                                    # la lámpara reflejada en el cristal (arriba, gris) asoma poco a poco: en la escena de antes aún no hay cristal
        h = x.shape[0]; m = 1 - np.clip((np.arange(h, dtype=np.float32)[:, None] / h - .135) / .035, 0, 1); g = np.clip((x.min(-1) / np.maximum(x.max(-1), 1e-4) - .45) / .25, 0, 1).astype(np.float32)
        x = x * (1 - m * cv2.blur(g, (5, 5)) * (1 - sm(31.68, 31.98, t)))[..., None].astype(np.float32)
    return x
def lente(y, k=.0011):
    """Las orillas de un objetivo de verdad separan un pelo el rojo y el azul."""
    h, w = y.shape[:2]
    def z(c, s): return cv2.warpAffine(c, np.float32([[s, 0, w / 2 * (1 - s)], [0, s, h / 2 * (1 - s)]]), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return np.stack([z(y[..., 0], 1 + k), y[..., 1], z(y[..., 2], 1 - k)], -1)
def foto(x, f, esc, w=W, h=H, con_subs=True):
    """Luz lineal (RGB) del fotograma f → imagen final BGR de 8 bits."""
    t = f / FPS; e = x.shape[1] / 1080; x = empalme(x, t); x = destello(resplandor(x, .11, escala=e), .05, escala=e); y = agx(vineta(x), EXPO[esc]); sx, sy = sacude(t)
    if sx or sy: z = 1 + .0026 * math.hypot(sx, sy) / 2; m = np.float32([[z, 0, y.shape[1] / 2 * (1 - z) + sx * e], [0, z, y.shape[0] / 2 * (1 - z) + sy * e]]); y = cv2.warpAffine(y, m, (y.shape[1], y.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    y = grano(amplia(np.clip(lente(y), 0, 1), W, H), .016, f)[..., ::-1].astype(np.float32).copy()
    if con_subs: subs(W).draw(y, t)
    if w != W: y = cv2.resize(y, (w, h), interpolation=cv2.INTER_AREA)
    return (np.clip(y, 0, 1) * 255 + .5).astype(np.uint8)


def sale(ruta, w, h, crf=14, pre='faster'): return subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:v', 'libx264', '-preset', pre, '-crf', str(crf), ruta], stdin=subprocess.PIPE)
def toma(esc, _T={}):
    if esc not in _T: _T.clear(); _T[esc] = Toma({int(os.path.basename(r)[:5]): r for r in glob.glob(f'{O}/pel/{esc}/*.pel')}, 3)
    return _T[esc]
def trozo_pel(q):
    """Un trozo hecho con los fotogramas de aquí: se crean los intermedios, se revela y se escribe out/partes/<trozo>.mp4."""
    esc, a, b = q; s = f'{O}/partes/{a:05d}_{b:05d}.mp4'; T = toma(esc); v = sale(s + '.tmp.mp4', W, H)
    for f in range(a, b): v.stdin.write(foto(T.final(f), f, esc).tobytes())
    v.stdin.close(); v.wait(); os.replace(s + '.tmp.mp4', s); return a, b, s
def afectados(q):
    """Fotogramas de una parte montada que salen de dibujos hechos después que ella (o que tienen uno al lado: el desenfoque mira a los vecinos)."""
    esc, a, b = q; s = f'{O}/partes/{a:05d}_{b:05d}.mp4'; D = {int(os.path.basename(r)[:5]): os.path.getmtime(r) for r in glob.glob(f'{O}/pel/{esc}/*.pel')}; L = sorted(D); n = {d for d in L if D[d] > os.path.getmtime(s)}
    A = {f for f in range(a - 1, b + 1) if any(L[i] in n for i in {max(0, bisect.bisect_right(L, f) - 1), min(len(L) - 1, bisect.bisect_left(L, f))})}; return sorted(f for f in range(a, b) if {f - 1, f, f + 1} & A)
def _yuv(q):
    esc, F = q; T = toma(esc)
    for f in F: open(f'{O}/parche/{f:05d}.yuv', 'wb').write(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-f', 'rawvideo', '-'], input=foto(T.final(f), f, esc).tobytes(), stdout=subprocess.PIPE, check=True).stdout)
    return len(F)
def _cose(q):
    """Mete los fotogramas nuevos en la parte sin tocar los demás (en YUV, sin conversiones de color)."""
    (esc, a, b), F = q; s = f'{O}/partes/{a:05d}_{b:05d}.mp4'; n = W * H * 3 // 2; F = set(F); lee = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', s, '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-'], stdout=subprocess.PIPE)
    c = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']; v = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', f'{W}x{H}', '-r', str(FPS), *c, '-i', '-', *c, '-c:v', 'libx264', '-preset', 'faster', '-crf', '10', s + '.tmp.mp4'], stdin=subprocess.PIPE)
    for f in range(a, b): y = lee.stdout.read(n); assert len(y) == n, (s, f); v.stdin.write(open(f'{O}/parche/{f:05d}.yuv', 'rb').read() if f in F else y)
    v.stdin.close(); assert v.wait() == 0; os.replace(s + '.tmp.mp4', s); [os.remove(f'{O}/parche/{f:05d}.yuv') for f in F]; return a, b, len(F)
def parche(solo=()):
    P = [(q, afectados(q)) for q in partes_pel() if not solo or q[0] in solo]; P = [p for p in P if p[1]]; os.makedirs(f'{O}/parche', exist_ok=True); print({q[1]: len(F) for q, F in P}, sum(len(F) for _, F in P), 'fotogramas', flush=True)
    C = [(q[0], F[i:i + 6]) for q, F in P for i in range(0, len(F), 6)]
    with ProcessPoolExecutor(int(os.environ.get('N', 4))) as e: list(e.map(_yuv, C)); [print(*x, flush=True) for x in e.map(_cose, P)]
def partes_pel(n=42):
    Q = []
    for k, (a, b) in TOMAS.items(): a, b = round(a * FPS), round(b * FPS); m = max(1, round((b - a) / n)); c = [a + (b - a) * i // m for i in range(m + 1)]; Q += [(k, x, y) for x, y in zip(c, c[1:])]
    return Q
def escena(f): return next(k for k, (a, b) in TOMAS.items() if round(a * FPS) <= f < round(b * FPS))
def une(L, s, sonido=f'{O}/sonido.wav', re_=True):
    open(f'{O}/partes/lista.txt', 'w').write(''.join(f"file '{x}'\n" for x in L)); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', f'{O}/partes/lista.txt', '-i', sonido, '-map', '0:v', '-map', '1:a'] + (['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '12M', '-bufsize', '24M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'] if re_ else ['-c:v', 'copy']) + ['-c:a', 'aac', '-b:a', '256k', '-t', str(DUR), '-movflags', '+faststart', s], check=True); print(s, os.path.getsize(s) // 1024, 'KB')


if __name__ == '__main__':
    os.makedirs(f'{O}/partes', exist_ok=True); a = sys.argv[1:]
    if a[:1] == ['--foto']:
        for t in a[1].split(','): f = round(float(t) * FPS); cv2.imwrite(f'{O}/foto_{f:05d}.jpg', foto(toma(escena(f)).final(f), f, escena(f)), [cv2.IMWRITE_JPEG_QUALITY, 94])
    elif a[:1] == ['--parche']:
        parche(a[2:])
        if a[1:2] != ['solo']: une([f'{O}/partes/{q[1]:05d}_{q[2]:05d}.mp4' for q in partes_pel()], f'{O}/despiece.mp4')
    else:
        Q = partes_pel(); F = [q for q in Q if (not a[1:] or q[0] in a[1:]) and not os.path.exists(f'{O}/partes/{q[1]:05d}_{q[2]:05d}.mp4')]
        with ProcessPoolExecutor(int(os.environ.get('N', 4))) as e: [print(*x, flush=True) for x in e.map(trozo_pel, F)]
        L = [f'{O}/partes/{q[1]:05d}_{q[2]:05d}.mp4' for q in Q]; f = [x for x in L if not os.path.exists(x)]
        if f: print('faltan', len(f), 'partes')
        elif not os.path.exists(f'{O}/sonido.wav'): print('partes listas; falta el sonido')
        else: une(L, f'{O}/despiece.mp4')
