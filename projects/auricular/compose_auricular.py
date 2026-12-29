"""Montaje de «El silencio está hecho de ruido»: fotogramas dibujados en 3D (out/pel, cola.py) → intermedios → revelado limpio (fondo liso, sin halos) + sacudidas + subtítulos en inglés + sonido.
    /opt/vis/bin/python compose_auricular.py --pel [escena …]    → out/auricular.mp4 (con escenas: solo esas partes)
    /opt/vis/bin/python compose_auricular.py --parche [solo [escena …]] → rehace en lo ya montado SOLO los fotogramas que dependen de dibujos más nuevos que su parte (segundos en vez de minutos) y une («solo» = sin unir)
    /opt/vis/bin/python compose_auricular.py --foto 0.5,3.2      → out/foto_*.jpg (fotogramas finales sueltos)"""
import bisect, glob, json, math, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
from scipy.interpolate import PchipInterpolator
R = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(R, '../..'); sys.path[:0] = [RAIZ, os.path.join(R, 'blender')]
from engine.intermedios import Toma
from engine.revelado import resplandor, agx, amplia, grano
from engine.subs import Subs, norm
from engine.fin_draw import hex_bgr
from plan import TOMAS, FPS, TOTAL, DUR, palabra
W, H = 1080, 1920; O = os.path.join(R, 'out'); cv2.setNumThreads(1)
AMBAR, COBRE, BLANCO = '#FFC44D', '#FF9A5C', '#FFFFFF'
# palabras en color (en minúsculas)
CLAVE = {w: AMBAR for w in 'silence noise apart holes ears hears before fifty millionths down disappear vanish voices copy ai one quiet together theirs'.split()}
SOLO = {'one': {2}, 'silence': {0, 1}, 'together': {0}}                                # «one» solo se colorea en «one person»
# lo que se lee: el guion tal cual, repartido en trozos (| = cambia el trozo)
TEXTO = """The silence in | your earbuds… | is made of | noise.
Take one | apart.
The tip.
The speaker.
The battery.
The antenna.
The chip.
And these | tiny holes?
They're | ears.
Microphones, | listening to | the world | outside.
A plane | roars…
and this one | hears it | before you do.
Now the chip has | fifty millionths | of a second | to draw | the same wave… | upside down.
The speaker | plays it.
Up meets | down…
and both | disappear.
That's why | engines | almost vanish,
but voices | don't:
they change | too fast | to copy.
In the lab, | AI headphones | go further:
look at | one person…
and everyone | else | goes quiet.
Put it back | together.
Two noises.
One silence.
Send this to | someone who | never takes | theirs off."""
def lineas():
    """Cada trozo de TEXTO con la hora de cada palabra (las que oyó el reconocedor, una a una)."""
    A = json.load(open(f'{R}/assets/asr.json')); i = 0; LN, K, V = [], {}, {}
    for j, tr in enumerate(re.split(r'[|\n]', TEXTO), 1):
        ws = []; K[j] = {}
        for w in tr.split():
            q = A[i]; assert norm(q['w']) == norm(w), (i, q['w'], w); t0, t1 = palabra(q['start'], q['end']); ws.append(dict(w=w, start=round(t0, 3), end=round(t1, 3))); c = norm(w); i += 1; V.setdefault(c, 0)
            if c in CLAVE and (c not in SOLO or V[c] in SOLO[c]): K[j][c] = CLAVE[c]
            V[c] += 1
        LN.append(dict(text=' '.join(w['w'] for w in ws), start=ws[0]['start'], end=ws[-1]['end'], words=ws))
    assert i == len(A), (i, len(A)); return LN, K
_S = {}
def subs(w):
    if w not in _S: L, K = lineas(); _S[w] = Subs(L, K, {}, y=330, size=96, style='accent', accent=hex_bgr(AMBAR), stroke=8, face='impact', max_words=9, max_chars=60, seguido=True)
    return _S[w]


EXPO, CONTRASTE, SAT = .95, 1.25, 1.14; CURVA = PchipInterpolator([0, .06, .12, .25, .5, .7, .81, .9, 1], [0, .043, .092, .232, .542, .797, .912, .974, 1])(np.linspace(0, 1, 4097)).astype(np.float32)          # blancos de anuncio (casi 245) sobre un fondo que se queda oscuro
# (segundo, píxeles a 1080): la cámara acusa el golpe
GOLPE = [(3.49, 5), (6.20, 1.5), (7.88, 2), (9.02, 2.5), (11.86, 2), (12.52, 4), (28.12, 4), (28.50, 4), (28.86, 4), (32.86, 1), (48.13, 4), (51.62, 4), (53.02, 5)]
# la torre sube justo antes de cerrarse: el encuadre la acompaña (se aleja un pelo y baja) para que la punta no se salga ni tape la palabra «noise»  (segundo, tamaño, bajada en píxeles a 1080)
ENC = np.array([(2.70, 1, 0), (2.90, .994, 4), (3.05, .972, 26), (3.133, .955, 52), (3.2, .92, 92), (3.267, .875, 150), (3.333, .876, 204), (3.4, .895, 190), (3.467, .915, 165), (3.6, .948, 104), (3.8, .984, 32), (4.0, 1, 0)]); _E = PchipInterpolator(ENC[:, 0], ENC[:, 1:])
def encuadre(t): return tuple(float(v) for v in _E(t)) if ENC[0, 0] < t < ENC[-1, 0] else (1., 0.)
def sacude(t):
    x = y = 0.
    for i, (a, k) in enumerate(GOLPE):
        d = t - a
        if 0 <= d < .45: e = k * math.exp(-d / .085); x += e * math.sin(d * 88 + i * 2.1); y += e * math.cos(d * 73 + i * 1.3)
    return x, y
def lente(y, k=.0006):
    """Las orillas de un objetivo de verdad separan un pelo el rojo y el azul."""
    h, w = y.shape[:2]
    def z(c, s): return cv2.warpAffine(c, np.float32([[s, 0, w / 2 * (1 - s)], [0, s, h / 2 * (1 - s)]]), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return np.stack([z(y[..., 0], 1 + k), y[..., 1], z(y[..., 2], 1 - k)], -1)
def foto(x, f, esc=None, w=W, h=H, con_subs=True):
    """Luz lineal (RGB) del fotograma f → imagen final BGR de 8 bits."""
    t = f / FPS; e = x.shape[1] / 1080; x = cv2.copyMakeBorder(x[5:-5, 5:-5], 5, 5, 5, 5, cv2.BORDER_REPLICATE)          # las orillas del dibujo salen un pelo oscuras
    y = agx(resplandor(x, .045, escala=e), EXPO, CONTRASTE, SAT); y = np.interp(np.clip(y, 0, 1), np.linspace(0, 1, 4097), CURVA).astype(np.float32); sx, sy = sacude(t); k, baja = encuadre(t)
    if sx or sy or k != 1 or baja: z = 1 + .0026 * math.hypot(sx, sy) / 2; m = np.float32([[z * k, 0, y.shape[1] / 2 * (1 - z * k) + sx * e], [0, z * k, z * (1500 * e * (1 - k) + baja * e) + y.shape[0] / 2 * (1 - z) + sy * e]]); y = cv2.warpAffine(y, m, (y.shape[1], y.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    y = grano(amplia(np.clip(lente(y), 0, 1), W, H), .011, f)[..., ::-1].astype(np.float32).copy()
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
        if a[1:2] != ['solo']: une([f'{O}/partes/{q[1]:05d}_{q[2]:05d}.mp4' for q in partes_pel()], f'{O}/auricular.mp4')
    else:
        Q = partes_pel(); F = [q for q in Q if (not a[1:] or q[0] in a[1:]) and not os.path.exists(f'{O}/partes/{q[1]:05d}_{q[2]:05d}.mp4')]
        with ProcessPoolExecutor(int(os.environ.get('N', 4))) as e: [print(*x, flush=True) for x in e.map(trozo_pel, F)]
        L = [f'{O}/partes/{q[1]:05d}_{q[2]:05d}.mp4' for q in Q]; f = [x for x in L if not os.path.exists(x)]
        if f: print('faltan', len(f), 'partes')
        elif not os.path.exists(f'{O}/sonido.wav'): print('partes listas; falta el sonido')
        else: une(L, f'{O}/auricular.mp4')
