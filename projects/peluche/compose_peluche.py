"""Montaje de «El peluche»: imagen en crudo (trozos de las máquinas) → revelado de cine + destellos + sacudidas + subtítulos en inglés + sonido.
    /opt/vis/bin/python compose_peluche.py                     → out/peluche.mp4 (de projects/peluche/trozos/*.mkv; 1080×1920)
    /opt/vis/bin/python compose_peluche.py --pel [escena …]    → lo mismo, pero con los fotogramas dibujados aquí (out/pel, cola.py); engine/intermedios.py crea los que faltan. Con escenas: solo esas partes
    /opt/vis/bin/python compose_peluche.py --previa DIR        → out/previa.mp4 (de las pruebas sueltas DIR/<escena>/*.png, 540×960)
    /opt/vis/bin/python compose_peluche.py --foto 0.5,3.2 DIR  → out/foto_*.jpg (fotogramas finales sueltos)"""
import glob, json, math, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(R, '../..'); sys.path[:0] = [RAIZ, os.path.join(R, 'blender')]
from engine.intermedios import Toma
from engine.revelado import abre, lineal, resplandor, destello, agx, vineta, amplia, grano
from engine.subs import Subs, norm
from engine.fin_draw import hex_bgr
from plan import TOMAS, FPS, TOTAL, DUR, N as TN, P as TP
W, H = 1080, 1920; O = os.path.join(R, 'out'); TR = os.path.join(R, 'trozos'); cv2.setNumThreads(1)
AMBAR, ROJO, BLANCO = '#FFC44D', '#FF4A3D', '#FFFFFF'
# palabras en color del narrador (en minúsculas); las del peluche van todas en ámbar
CLAVE = {'real': AMBAR, 'quote': AMBAR, 'three': AMBAR, 'ten': AMBAR, 'taught': AMBAR, 'panda': AMBAR, 'microphone': AMBAR, 'internet': AMBAR, 'adults': ROJO, 'rules': AMBAR, 'limits': ROJO, 'obeys': AMBAR, '10': ROJO, '20': ROJO, '40': ROJO, 'forgot': ROJO, 'pulled': AMBAR, 'homes': ROJO, 'christmas': AMBAR, 'knives': ROJO, 'half': AMBAR, 'hour': AMBAR}
# lo que se lee: el guion tal cual, repartido en trozos (| = cambia el trozo); el peluche entre comillas y en ámbar
TEXTO = dict(P="""“Knives are | commonly stored | in specific areas | of the home.”
“Knife blocks. | Drying racks. | The garage…”""", N="""That's a | real quote.
From a | stuffed animal… | sold for kids | as young as | three.
It didn't name | one place.
It named | ten.
Who taught it | that?
Outside, | a panda.
Inside, | no recorded phrases.
Just a | microphone, | the internet… | and an AI | built for adults.
To make it safe | for kids, | it gets rules:
some things | are off limits.
And at first… | it obeys.
But researchers | kept talking to it.
Pushing it.
10 minutes.
20.
40.
And every new line | buried the rules | deeper… | until it | forgot them.
Amazon pulled it.
But the ones | already sold… | are still in | people's homes.
Send this | to anyone | who gave one | for Christmas.
And if there's | one in your house, | sit down with it | for half an hour… | and ask it | where the | knives are.""")
def lineas():
    """Cada trozo de TEXTO con la hora de cada palabra (las que oyó el reconocedor, una a una)."""
    T_ = []
    for f, m, v in (('asr2', TP, 'P'), ('asr', TN, 'N')):
        A = json.load(open(f'{R}/assets/{f}.json')); i = 0
        for tr in re.split(r'[|\n]', TEXTO[v]):
            ws = []
            for w in tr.split():
                q = A[i]; assert norm(q['w']) == norm(w), (q['w'], w); t0 = m(q['start'] + .001); ws.append(dict(w=w, start=round(t0, 3), end=round(t0 + q['end'] - q['start'], 3))); i += 1
            T_.append((v, ws))
        assert i == len(A), (v, i, len(A))
    T_.sort(key=lambda q: q[1][0]['start']); LN, K = [], {}
    for i, (v, ws) in enumerate(T_, 1): LN.append(dict(text=' '.join(w['w'] for w in ws), start=ws[0]['start'], end=ws[-1]['end'], words=ws)); K[i] = {norm(w['w']): AMBAR if v == 'P' else CLAVE[norm(w['w'])] for w in ws if v == 'P' or norm(w['w']) in CLAVE}
    return LN, K
_S = {}
def subs(w):
    if w not in _S: L, K = lineas(); _S[w] = Subs(L, K, {}, y=330, size=96, style='accent', accent=hex_bgr(AMBAR), stroke=8, face='impact', max_words=9, max_chars=60, seguido=True)
    return _S[w]


EXPO = dict(gancho=.9, cama=.9, casita=.9, costura=.9, normas=.9, mesa=.9, tienda=.9, calle=.9, regalo=.9, silla=.9)
GOLPE = [(.31, 9), (4.02, 5), (30.42, 10), (30.80, 10), (31.20, 10), (31.58, 11), (37.97, 5), (39.09, 7), (39.98, 9), (44.71, 22), (46.31, 14), (55.42, 9), (57.0, 5)]          # (segundo, píxeles a 1080): la cámara acusa el golpe
def sacude(t):
    x = y = 0.
    for i, (a, k) in enumerate(GOLPE):
        d = t - a
        if 0 <= d < .45: e = k * math.exp(-d / .085); x += e * math.sin(d * 88 + i * 2.1); y += e * math.cos(d * 73 + i * 1.3)
    return x, y
def sm(a, b, t): u = min(1, max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u)
def luces(x, t):
    """Destellos que tapan la pantalla: los ojos apuntan a la cámara."""
    h, w = x.shape[:2]; X, Y = np.meshgrid(np.linspace(0, 1, w, dtype=np.float32), np.linspace(0, h / w, h, dtype=np.float32))
    for a, b, c, d, u, v, col, f in ((9.82, 9.99, 10.0, 10.28, .33, .53, (1., .47, .12), 5.5),):
        k = sm(a, b, t) if t < c else 1 - sm(c, d, t)
        if k > 0: r = np.sqrt((X - u) ** 2 + (Y - v * h / w) ** 2); g = np.exp(-r / (.06 + .80 * k)) * f * k ** 2 + .55 * k ** 3 + 2.2 * k * np.exp(-((Y - v * h / w) / .010) ** 2) * np.exp(-np.abs(X - u) / .45); x = x + g[..., None] * np.array(col, np.float32)
    return x
# apagones: (se va la luz desde, hasta, vuelve desde, hasta, las luces propias se apagan desde, hasta); a oscuras solo se ven los ojos encendidos
NEGRO = [(3.97, 4.13, 4.52, 5.10, 4.04, 4.14), (46.84, 46.98, 47.10, 47.52, 98, 99), (52.94, 53.07, 53.16, 53.70, 53.05, 53.12)]
def noche(x, t):
    for a, b, c, d, e, f in NEGRO:
        if a < t < d:
            g = 1 - sm(a, b, t) if t < c else sm(c, d, t); l = x[..., :1] - .8 * x[..., 2:]; k = np.clip((l - .5) / 1.2, 0, 1) ** 1.5 * (1 - sm(e, f, t) if t < (b + c) / 2 - .001 else 1.); x = x * (g + (1 - g) * k)
    return x
# empalmes: el primer fotograma de una escena sale con el color y el desenfoque del último de la anterior, y se le pasa enseguida
COLOR = [(27.45, .32, (.786, .657, .795)), (34.45, .26, (2.68, 2.55, 2.25))]; VELO = [(50.45, .36, (3.9, 1.95, .62))]; BORRA = [(34.45, .24, 26.)]
def empalme(x, t):
    for a, d, c in COLOR:
        if a <= t < a + d: x = x * (1 + (np.array(c, np.float32) - 1) * (1 - sm(a, a + d, t)))
    for a, d, s in BORRA:
        if a <= t < a + d: x = cv2.GaussianBlur(x, (0, 0), max(.3, s * x.shape[1] / 1080 * (1 - sm(a, a + d, t))))
    for a, d, c in VELO:
        if a <= t < a + d: x = x + np.array(c, np.float32) * (1 - sm(a, a + d, t)) ** 2
    return x
def lente(y, k=.0011):
    """Las orillas de un objetivo de verdad separan un pelo el rojo y el azul."""
    h, w = y.shape[:2]
    def z(c, s): return cv2.warpAffine(c, np.float32([[s, 0, w / 2 * (1 - s)], [0, s, h / 2 * (1 - s)]]), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return np.stack([z(y[..., 0], 1 + k), y[..., 1], z(y[..., 2], 1 - k)], -1)
def foto(x, f, esc, w=W, h=H, con_subs=True):
    """Luz lineal (RGB) del fotograma f → imagen final BGR de 8 bits."""
    t = f / FPS; e = x.shape[1] / 1080; x = noche(luces(empalme(x, t), t), t); x = destello(resplandor(x, .11, escala=e), .05, escala=e); y = agx(vineta(x), EXPO[esc]); sx, sy = sacude(t)
    if sx or sy: z = 1 + .0026 * math.hypot(sx, sy) / 2; m = np.float32([[z, 0, y.shape[1] / 2 * (1 - z) + sx * e], [0, z, y.shape[0] / 2 * (1 - z) + sy * e]]); y = cv2.warpAffine(y, m, (y.shape[1], y.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    y = grano(amplia(np.clip(lente(y), 0, 1), W, H), .016, f)[..., ::-1].astype(np.float32).copy()
    if con_subs: subs(W).draw(y, t)
    if w != W: y = cv2.resize(y, (w, h), interpolation=cv2.INTER_AREA)
    return (np.clip(y, 0, 1) * 255 + .5).astype(np.uint8)


def tubo(f, w, h, c, vf): return subprocess.Popen(['ffmpeg', '-v', 'error', '-i', f, '-vf', vf, '-f', 'rawvideo', '-'], stdout=subprocess.PIPE, bufsize=w * h * c * 4)
def sale(ruta, w, h, crf=14, pre='faster'): return subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:v', 'libx264', '-preset', pre, '-crf', str(crf), ruta], stdin=subprocess.PIPE)
def trozo(q):
    """Un trozo entero: decodifica, revela y escribe out/partes/<trozo>.mp4."""
    ruta, esc, a, b = q; s = f'{O}/partes/{a:05d}_{b:05d}.mp4'; w, h = 720, 1280; p = tubo(ruta, w, h, 3, 'scale=in_color_matrix=bt709:in_range=full:out_range=full:flags=accurate_rnd+full_chroma_int,format=rgb48le'); v = sale(s + '.tmp.mp4', W, H); n = 0
    for f in range(a, b):
        d = p.stdout.read(w * h * 6)
        if len(d) < w * h * 6: break
        v.stdin.write(foto(lineal(np.frombuffer(d, np.uint16).reshape(h, w, 3).astype(np.float32) / 65535), f, esc).tobytes()); n += 1
    p.stdout.close(); p.wait(); v.stdin.close(); v.wait(); assert n == b - a, (ruta, n, b - a); os.replace(s + '.tmp.mp4', s); return a, b, s
def toma(esc, _T={}):
    if esc not in _T: _T.clear(); _T[esc] = Toma({int(os.path.basename(r)[:5]): r for r in glob.glob(f'{O}/pel/{esc}/*.pel')}, 3)
    return _T[esc]
def trozo_pel(q):
    """Un trozo hecho con los fotogramas de aquí: se crean los intermedios, se revela y se escribe out/partes/<trozo>.mp4."""
    esc, a, b = q; s = f'{O}/partes/{a:05d}_{b:05d}.mp4'; T = toma(esc); v = sale(s + '.tmp.mp4', W, H)
    for f in range(a, b): v.stdin.write(foto(T.final(f), f, esc).tobytes())
    v.stdin.close(); v.wait(); os.replace(s + '.tmp.mp4', s); return a, b, s
def partes_pel(n=42):
    Q = []
    for k, (a, b) in TOMAS.items(): a, b = round(a * FPS), round(b * FPS); m = max(1, round((b - a) / n)); c = [a + (b - a) * i // m for i in range(m + 1)]; Q += [(k, x, y) for x, y in zip(c, c[1:])]
    return Q
def escena(f): return next(k for k, (a, b) in TOMAS.items() if round(a * FPS) <= f < round(b * FPS))
def previa(q):
    d, k, n = q; L = {}; [L.__setitem__(int(os.path.basename(r)[:5]), r) for r in glob.glob(f'{d}/*/*.png') if not r.endswith('_n.png')]; s = f'{O}/partes/previa_{k}.mp4'; v = sale(s, 540, 960, 20, 'veryfast'); T = sorted(L); T = T[len(T) * k // n:len(T) * (k + 1) // n]
    fin = {a: b for a, b in zip(sorted(L), sorted(L)[1:] + [TOTAL])}
    for f in T:
        x = abre(L[f])[0]; x = cv2.resize(x, (540, 960), interpolation=cv2.INTER_CUBIC)
        for j in range(f, fin[f]): v.stdin.write(foto(np.maximum(x, 0), j, escena(f), 540, 960).tobytes())
    v.stdin.close(); v.wait(); return s
def une(L, s, sonido=f'{O}/sonido.wav', re_=True):
    open(f'{O}/partes/lista.txt', 'w').write(''.join(f"file '{x}'\n" for x in L)); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', f'{O}/partes/lista.txt', '-i', sonido, '-map', '0:v', '-map', '1:a'] + (['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '12M', '-bufsize', '24M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'] if re_ else ['-c:v', 'copy']) + ['-c:a', 'aac', '-b:a', '256k', '-t', str(DUR), '-movflags', '+faststart', s], check=True); print(s, os.path.getsize(s) // 1024, 'KB')


if __name__ == '__main__':
    os.makedirs(f'{O}/partes', exist_ok=True); a = sys.argv[1:]
    if a[:1] == ['--previa']:
        with ProcessPoolExecutor(4) as e: L = list(e.map(previa, [(a[1], k, 4) for k in range(4)]))
        une(L, f'{O}/previa.mp4', re_=False)
    elif a[:1] == ['--pel']:
        Q = partes_pel(); F = [q for q in Q if (not a[1:] or q[0] in a[1:]) and not os.path.exists(f'{O}/partes/{q[1]:05d}_{q[2]:05d}.mp4')]
        with ProcessPoolExecutor(int(os.environ.get('N', 4))) as e: [print(*x, flush=True) for x in e.map(trozo_pel, F)]
        L = [f'{O}/partes/{q[1]:05d}_{q[2]:05d}.mp4' for q in Q]; f = [x for x in L if not os.path.exists(x)]
        if f: print('faltan', len(f), 'partes')
        else: une(L, f'{O}/peluche.mp4')
    elif a[:1] == ['--foto']:
        for t in a[1].split(','):
            f = round(float(t) * FPS); r = f'{a[2]}/{f:05d}.png'; r = r if os.path.exists(r) else f'{a[2]}/{escena(f)}/{f:05d}.png'; cv2.imwrite(f'{O}/foto_{f:05d}.jpg', foto(abre(r)[0], f, escena(f)), [cv2.IMWRITE_JPEG_QUALITY, 94])
    else:
        Q = []
        for r in sorted(glob.glob(f'{TR}/*.mkv')):
            m = re.fullmatch(r'([a-z]+)_(\d+)_(\d+)\.mkv', os.path.basename(r))
            if m: Q.append((r, m[1], int(m[2]), int(m[3])))
        Q.sort(key=lambda q: q[2]); assert Q[0][2] == 0 and Q[-1][3] == TOTAL and all(x[3] == y[2] for x, y in zip(Q, Q[1:])), [q[1:] for q in Q]
        F = [q for q in Q if '--todo' in a or not os.path.exists(f'{O}/partes/{q[2]:05d}_{q[3]:05d}.mp4')]
        with ProcessPoolExecutor(4) as e: [print(*x, flush=True) for x in e.map(trozo, F)]
        une([f'{O}/partes/{q[2]:05d}_{q[3]:05d}.mp4' for q in Q], f'{O}/peluche.mp4')
