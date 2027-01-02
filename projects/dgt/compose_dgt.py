"""Montaje de «El hacker de la DGT»: fotogramas dibujados en 3D (out/pel, cola.py) → intermedios → revelado de cine + velo de luz en las uniones claras + subtítulos + sonido.
    /opt/vis/bin/python compose_dgt.py --pel [escena …]    → out/dgt.mp4 (con escenas: solo esas partes)
    /opt/vis/bin/python compose_dgt.py --parche [solo [escena …]] → rehace en lo ya montado SOLO los fotogramas que dependen de dibujos más nuevos que su parte y une («solo» = sin unir)
    /opt/vis/bin/python compose_dgt.py --foto 0.5,3.2      → out/foto_*.jpg (fotogramas finales sueltos)"""
import bisect, glob, json, math, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
from scipy.interpolate import PchipInterpolator
R = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(R, '../..'); sys.path[:0] = [RAIZ, os.path.join(R, 'blender')]
from engine.intermedios import Toma
from engine.revelado import resplandor, destello, agx, vineta, amplia, grano
from engine.subs import Subs, norm
from engine.fin_draw import hex_bgr
from plan import TOMAS, FPS, TOTAL, DUR
W, H = 1080, 1920; O = os.path.join(R, 'out'); cv2.setNumThreads(1)
AMBAR, BLANCO = '#FFC44D', '#FFFFFF'
# palabras en color (normalizadas); SOLO = qué veces (0 = la primera) si no son todas
CLAVE = {w: AMBAR for w in '21 años dgt ia error jefe puertas falla repite 27 23 cede chat 100 12 alarma apaga todo matrícula nombre ip casa ojo nunca multa sms padres'.split()}
SOLO = {'años': {0}, 'dgt': {0, 1, 3}, 'ia': {0, 1, 2}, 'todo': {0}, 'matrícula': {0, 1}, 'casa': {0}}
OYE = {'uno': '1', 'dos': '2', 'tres': '3', 'cuatro': '4', 'cinco': '5'}                # el reconocedor escribe las cifras
# lo que se lee: el guion tal cual, repartido en trozos (| = cambia el trozo)
TEXTO = """21 años.
Son los que tiene | el detenido | por hackear | la DGT.
Su arma: | una IA.
Su error… | tú también | lo cometerías.
Paso a paso, | según la | investigación.
Uno: | una IA jefe | reparte | el trabajo | entre otras | muchas.
Dos: | prueban | todas las puertas | a la vez.
Tres: | si un intento | falla, | la IA lee | el error, | lo corrige | y repite.
Con una IA así, | Google contó | 27 acciones | en 23 segundos.
Cuatro: | una puerta | cede.
El chat | de la propia | DGT.
Cinco: | copian | más de 100 | archivos | de denuncias.
La alarma | salta | 12 días | después.
La DGT | lo apaga | todo.
Miles de coches, | sin matrícula.
¿Y el error?
Con todo eso | delante… | buscó | su propio | nombre.
Y eso | dejó | su IP: | la matrícula | de su conexión.
Llevaba | directa | a su casa.
Ojo: | la DGT | nunca | te pide pagar | una multa | por SMS.
Mándaselo | a tus padres."""
def lineas():
    """Cada trozo de TEXTO con la hora de cada palabra (las que oyó el reconocedor, una a una)."""
    A = json.load(open(f'{O}/voz/palabras.json')); i = 0; LN, K, V = [], {}, {}
    for j, tr in enumerate(re.split(r'[|\n]', TEXTO), 1):
        ws = []; K[j] = {}
        for w in tr.split():
            q = A[i]; assert norm(q['w']) == OYE.get(norm(w), norm(w)), (i, q['w'], w); t0, t1 = q['a'], max(q['b'], q['a'] + .12); ws.append(dict(w=w, start=round(t0, 3), end=round(t1, 3))); c = norm(w); i += 1; V.setdefault(c, 0)
            if c in CLAVE and (c not in SOLO or V[c] in SOLO[c]): K[j][c] = CLAVE[c]
            V[c] += 1
        LN.append(dict(text=' '.join(w['w'] for w in ws), start=ws[0]['start'], end=ws[-1]['end'], words=ws))
    assert i == len(A), (i, len(A)); return LN, K
TOPE = dict(canon=40, ciudad=40, archivo=40, coches=40, calle=44)                       # píxeles de estela en los vuelos rápidos
OBT = {'canon': [(2.10, .30), (2.24, .085), (3.95, .085), (4.45, .40), (5.1, .5)], 'puertas': [(15.12, .5), (15.34, .5), (15.42, .22), (16.15, .20), (16.45, .40), (17.9, .5)], 'archivo': [(32.36, .5), (32.46, .14), (32.92, .14), (33.1, .22), (35.2, .22), (35.5, .45)], 'ip': [(48.55, .5), (48.62, .02)], 'calle': [(50.93, .5), (51.02, .22)]}                      # obturador por instantes: en el vuelo entre matrículas, muy corto para que se lean al pasar (con .5 son solo rayas)
_S = {}
def subs(w):
    if w not in _S: L, K = lineas(); _S[w] = Subs(L, K, {}, y=330, size=96, style='accent', accent=hex_bgr(AMBAR), stroke=8, face='impact', max_words=9, max_chars=60, seguido=True)
    return _S[w]


APARTA = [(23.5, 25.9, 752), (25.9, 27.1, 285)]                                          # subtítulos que se apartan de lo que tienen detrás (hora de entrada del trozo, altura): aquí, el marcador de los 27
EXPO, CONTRASTE, SAT = .55, 1.18, 1.16
LUZ = [(5.25, 0.), (5.55, .5), (8.90, .45), (14.55, .45), (15.05, 0.), (32.46, 0.), (32.56, -.6), (32.82, -.6), (33.1, 0.), (39.84, 0.), (39.95, 1.1), (40.9, 1.), (41.4, .6), (43., .5), (45., .3), (45.9, 0.)]                                             # exposición de más (en pasos de diafragma) por instantes: la placa de noche, en un móvil a pleno día, quedaba oscura
# uniones que pasan por la luz: (segundo, cuánto antes empieza, cuánto después acaba, blanco cálido o frío)
VELOS = [(30.55, .12, .22, (1., .955, .88)), (32.40, .12, .22, (1., .955, .88))]
def velo(y, t):
    for s, a, b, c in VELOS:
        if s - a < t < s + b: u = (t - s + a) / a if t < s else 1 - (t - s) / b; u = u * u * (3 - 2 * u); y = y * (1 - u) + np.array(c, np.float32) * u
    return y
def lente(y, k=.0006):
    """Las orillas de un objetivo de verdad separan un pelo el rojo y el azul."""
    h, w = y.shape[:2]
    def z(c, s): return cv2.warpAffine(c, np.float32([[s, 0, w / 2 * (1 - s)], [0, s, h / 2 * (1 - s)]]), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return np.stack([z(y[..., 0], 1 + k), y[..., 1], z(y[..., 2], 1 - k)], -1)
def foto(x, f, esc=None, w=W, h=H, con_subs=True):
    """Luz lineal (RGB) del fotograma f → imagen final BGR de 8 bits."""
    t = f / FPS; e = x.shape[1] / 1080; x = cv2.copyMakeBorder(x[5:-5, 5:-5], 5, 5, 5, 5, cv2.BORDER_REPLICATE)          # las orillas del dibujo salen un pelo oscuras
    y = velo(agx(vineta(destello(resplandor(x, .09, escala=e), .05, escala=e), .28), EXPO + (float(np.interp(t, [q[0] for q in LUZ], [q[1] for q in LUZ])) if t >= LUZ[0][0] else 0.), CONTRASTE, SAT), t); y = grano(amplia(np.clip(lente(np.clip(y, 0, 1).astype(np.float32)), 0, 1), W, H), .013, f)[..., ::-1].astype(np.float32).copy()
    if con_subs: S = subs(W); c = next((c for c in S.chunks if c['t0'] <= t < c['t1']), None); S.y = next((q for a, b, q in APARTA if c and a <= c['t0'] < b), 330); S.draw(y, t)
    if w != W: y = cv2.resize(y, (w, h), interpolation=cv2.INTER_AREA)
    return (np.clip(y, 0, 1) * 255 + .5).astype(np.uint8)


def sale(ruta, w, h, crf=14, pre='faster'): return subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:v', 'libx264', '-preset', pre, '-crf', str(crf), ruta], stdin=subprocess.PIPE)
def toma(esc, _T={}):
    if esc not in _T: _T.clear(); _T[esc] = Toma({int(os.path.basename(r)[:5]): r for r in glob.glob(f'{O}/pel/{esc}/*.pel')}, 3)
    return _T[esc]
def trozo_pel(q):
    """Un trozo hecho con los fotogramas de aquí: se crean los intermedios, se revela y se escribe out/partes/<trozo>.mp4."""
    esc, a, b = q; s = f'{O}/partes/{a:05d}_{b:05d}.mp4'; T = toma(esc); v = sale(s + '.tmp.mp4', W, H)
    for f in range(a, b): v.stdin.write(acaba(esc, f).tobytes())
    v.stdin.close(); v.wait(); os.replace(s + '.tmp.mp4', s); return a, b, s
def afectados(q):
    """Fotogramas de una parte montada que salen de dibujos hechos después que ella (o que tienen uno al lado: el desenfoque mira a los vecinos)."""
    esc, a, b = q; s = f'{O}/partes/{a:05d}_{b:05d}.mp4'; D = {int(os.path.basename(r)[:5]): os.path.getmtime(r) for r in glob.glob(f'{O}/pel/{esc}/*.pel')}; L = sorted(D); n = {d for d in L if D[d] > os.path.getmtime(s)}
    A = {f for f in range(a - 1, b + 1) if any(L[i] in n for i in {max(0, bisect.bisect_right(L, f) - 1), min(len(L) - 1, bisect.bisect_left(L, f))})}; return sorted(f for f in range(a, b) if {f - 1, f, f + 1} & A)
def _yuv(q):
    esc, F = q; T = toma(esc)
    for f in F: open(f'{O}/parche/{f:05d}.yuv', 'wb').write(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-f', 'rawvideo', '-'], input=acaba(esc, f).tobytes(), stdout=subprocess.PIPE, check=True).stdout)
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
def obturador(esc, f):
    P = OBT.get(esc); return float(np.interp(f / FPS, [p[0] for p in P], [p[1] for p in P])) if P else .5
def acaba(esc, f, **k): return foto(toma(esc).final(f, obturador=obturador(esc, f), tope=TOPE.get(esc, 26)), f, esc, **k)
def escena(f): return next(k for k, (a, b) in TOMAS.items() if round(a * FPS) <= f < round(b * FPS))
def une(L, s, sonido=f'{O}/sonido.wav', re_=True):
    open(f'{O}/partes/lista.txt', 'w').write(''.join(f"file '{x}'\n" for x in L)); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', f'{O}/partes/lista.txt', '-i', sonido, '-map', '0:v', '-map', '1:a'] + (['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '12M', '-bufsize', '24M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'] if re_ else ['-c:v', 'copy']) + ['-c:a', 'aac', '-b:a', '256k', '-t', str(DUR), '-movflags', '+faststart', s], check=True); print(s, os.path.getsize(s) // 1024, 'KB')


if __name__ == '__main__':
    os.makedirs(f'{O}/partes', exist_ok=True); a = sys.argv[1:]
    if a[:1] == ['--foto']:
        for t in a[1].split(','): f = round(float(t) * FPS); cv2.imwrite(f'{O}/foto_{f:05d}.jpg', acaba(escena(f), f), [cv2.IMWRITE_JPEG_QUALITY, 94])
    elif a[:1] == ['--parche']:
        parche(a[2:])
        if a[1:2] != ['solo']: une([f'{O}/partes/{q[1]:05d}_{q[2]:05d}.mp4' for q in partes_pel()], f'{O}/dgt.mp4')
    else:
        Q = partes_pel(); F = [q for q in Q if (not a[1:] or q[0] in a[1:]) and not os.path.exists(f'{O}/partes/{q[1]:05d}_{q[2]:05d}.mp4')]
        with ProcessPoolExecutor(int(os.environ.get('N', 4))) as e: [print(*x, flush=True) for x in e.map(trozo_pel, F)]
        L = [f'{O}/partes/{q[1]:05d}_{q[2]:05d}.mp4' for q in Q]; f = [x for x in L if not os.path.exists(x)]
        if f: print('faltan', len(f), 'partes')
        elif not os.path.exists(f'{O}/sonido.wav'): print('partes listas; falta el sonido')
        else: une(L, f'{O}/dgt.mp4')
