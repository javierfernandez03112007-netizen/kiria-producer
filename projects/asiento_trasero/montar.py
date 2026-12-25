"""«Asiento trasero» · MONTAJE: carretera (web/) + interior (Blender, cada luz por separado) + pantallas + espejo → fotogramas 1080×1920.
La cámara son los ojos: no cambia de sitio, solo gira. Cada vista del interior se calculó una vez; aquí se gira la mirada, se encienden y apagan las luces
y se abre el «portal» del retrovisor (el marco crece y lo de dentro casi no: acabas dentro del espejo sin ningún corte).
Uso: python3 montar.py --fotos 1.0 8.8 … | --tramo proceso procesos [ini fin]      VISTAS=out/bajo para probar con las vistas pequeñas"""
import json, math, os, subprocess, sys, time
import cv2
import numpy as np

RAIZ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, RAIZ)
import pantallas as PT
cv2.setNumThreads(1)
W, H = 1080, 1920; D = json.load(open(os.path.join(RAIZ, 'out', 'linea.json'))); FPS, N = D['fps'], D['n']; A = {k: np.array(v, np.float64) for k, v in D.items() if isinstance(v, list) and len(v) == N}
DV = os.path.join(RAIZ, os.environ.get('VISTAS', 'out/vistas')); DC = os.path.join(RAIZ, os.environ.get('CARRETERA', 'out/carretera')); GR = ['pantalla', 'cuadro', 'fuera', 'cielo', 'piloto', 'botones', 'aviso']
OJO = np.array([.38, -.02, 1.24]); rad = np.radians
def en(k, f): x = min(N - 1.001, max(0, f)); i = int(x); return A[k][i] * (1 - (x - i)) + A[k][i + 1] * (x - i)
def suave(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)


def base(g, c, r):                                         # derecha, arriba, delante (espacio del coche)
    g, c, r = rad(g), rad(c), rad(r); f = np.array([-math.sin(g) * math.cos(c), -math.cos(g) * math.cos(c), math.sin(c)]); d0 = np.array([-math.cos(g), math.sin(g), 0.]); a0 = np.cross(d0, f)
    return np.stack([d0 * math.cos(r) + a0 * math.sin(r), a0 * math.cos(r) - d0 * math.sin(r), f])


PX = 4                                                     # los mapas se calculan en una rejilla cada 4 px y se amplían
_gx, _gy = np.meshgrid((np.arange(0, W + PX, PX) + .0) , (np.arange(0, H + PX, PX) + .0))


def rayos(B, fov):                                         # dirección de cada nudo de la rejilla (sin normalizar)
    k = math.tan(rad(fov) / 2); x = (_gx + .5 - W / 2) / (H / 2) * k; y = -(_gy + .5 - H / 2) / (H / 2) * k
    return x[..., None] * B[0] + y[..., None] * B[1] + B[2]


def ampliar(m):                                            # rejilla → mapa entero
    return cv2.warpAffine(m.astype(np.float32), np.array([[1 / PX, 0, 0], [0, 1 / PX, 0]], np.float64), (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)


class Vista:
    def __init__(s, nombre, dir_=None):
        d = os.path.join(dir_ or DV, nombre); s.c = json.load(open(os.path.join(d, 'cam.json'))); s.W, s.H = s.c['W'], s.c['H']; s.G = {g: np.load(os.path.join(d, g + '.npy'), mmap_mode='r') for g in GR}
        s.M = {m: np.load(os.path.join(d, m + '.npy')).astype(np.float32) for m in ('alfa', 'm_espejo', 'm_pantalla', 'm_cuadro')}; s.pers = s.c['tipo'] == 'persp'
        if s.pers: s.B = base(s.c['guin'], s.c['cab'], 0); s.k = s.H / 2 / math.tan(rad(s.c['fov']) / 2)
    def mapa(s, d):                                        # dirección → píxel de esta vista
        if s.pers:
            z = d @ s.B[2]; q = np.where(z > .05, z, np.nan); return s.W / 2 + (d @ s.B[0]) / q * s.k - .5, s.H / 2 - (d @ s.B[1]) / q * s.k - .5
        g = np.degrees(np.arctan2(-d[..., 0], -d[..., 1])); g = np.where(g < -100, g + 360, g); c = np.degrees(np.arctan2(d[..., 2], np.hypot(d[..., 0], d[..., 1]))); (g0, g1), (c0, c1) = s.c['guin'], s.c['cab']
        return (g - g0) / (g1 - g0) * s.W - .5, (c1 - c) / (c1 - c0) * s.H - .5
    def recorte(s, mx, my, m=4):
        ok = np.isfinite(mx) & (mx > -40) & (mx < s.W + 40) & (my > -40) & (my < s.H + 40)
        if ok.sum() < 6: return None
        x0, x1 = int(max(0, mx[ok].min() - m)), int(min(s.W, mx[ok].max() + m + 2)); y0, y1 = int(max(0, my[ok].min() - m)), int(min(s.H, my[ok].max() + m + 2)); return (x0, y0, x1, y1) if x1 - x0 > 4 and y1 - y0 > 4 else None
    def mezcla(s, w, r):                                   # suma de luces en el recorte
        x0, y0, x1, y1 = r; o = np.zeros((y1 - y0, x1 - x0, 3), np.float32)
        for g in GR:
            c = np.asarray(w[g], np.float32)
            if c.max() > 1e-6: o += s.G[g][y0:y1, x0:x1].astype(np.float32) * c
        return o


V = {}
def vista(n):
    if n not in V: V[n] = Vista(n)
    return V[n]


def pasar(im, mx, my, r, inter=cv2.INTER_LINEAR, borde=cv2.BORDER_REPLICATE):
    return cv2.remap(im, np.nan_to_num(mx - r[0], nan=-1e4), np.nan_to_num(my - r[1], nan=-1e4), inter, borderMode=borde)


# ---------------------------------------------------------------- luces de cada instante (ya en brillo de imagen: 0,18 = gris medio)
def luces(f):
    t = f / FPS; p, al, ve = en('pulso', f), en('rojo', f), en('verde', f); vela = .5 + .5 * math.sin(t * 7.3) * math.sin(t * 3.1); off = 1 - al
    ba = en('barras', f)
    pant = np.array([.9, 1.25, 1.75]) * (1.0 + .5 * ba) + al * (np.array([1.1, .16, .12]) + p * np.array([26., 3.2, 2.4])) + ve * np.array([1.2, 9.5, 4.2]) * (1 + 1.6 * math.exp(-max(0, t - D['clic'] - .12) * 5)) + off * np.array([.7, 1.0, 1.5])
    cua = np.array([.80, 1.10, 1.55]) + al * p * np.array([1.1, .08, .06]); fue = np.array([1.75, 1.95, 2.2]) * (.92 + .16 * vela)
    ad = 1 + 2.1 * max(en('portal', f), .55 * max(0., 1 - abs(en('guin', f) - 43.9) / 9)); pant = pant * ad; fue = fue * ad; cua = cua * ad
    return dict(pantalla=pant, cuadro=cua, fuera=fue, cielo=np.array([.05, .08, .14]), piloto=np.array([5.2, .30, .20]) * (.94 + .12 * vela), botones=np.array([8., 7.2, 6.2]), aviso=al * p * np.array([46., 2.6, 1.5]))


# ---------------------------------------------------------------- lluvia en la luneta (roja por las luces de atrás)
class Luneta:
    def __init__(s, w=900, h=700):
        r = np.random.default_rng(5); s.w, s.h = w, h; n = 620; s.x, s.y, s.r, s.f = r.uniform(0, w, n), r.uniform(0, h, n), 2.2 + 8.5 * r.random(n) ** 3, r.random(n); s.vel = np.where(r.random(n) < .10, r.uniform(20, 70, n), r.uniform(0, 1.2, n)); s.ve = r.uniform(1.1, 1.7, n)
    def img(s, t):
        a = np.zeros((s.h, s.w), np.float32); b = np.zeros_like(a)
        for i in range(len(s.x)):
            y = (s.y[i] + s.vel[i] * t * (1 + .6 * math.sin(t * 1.3 + i))) % s.h; r = s.r[i]; x = s.x[i] + (2 * math.sin(y * .05 + i) if s.vel[i] > 2 else 0); c = (int(x * 16), int(y * 16)); e = (int(r * 16), int(r * s.ve[i] * 16))
            cv2.ellipse(a, c, e, 0, 0, 360, .62, -1, cv2.LINE_AA, 4); cv2.ellipse(b, (c[0], c[1] + int(r * 6)), (int(e[0] * .62), int(e[1] * .42)), 0, 0, 360, 1., -1, cv2.LINE_AA, 4); cv2.ellipse(b, (c[0], c[1] - int(r * 8)), (int(e[0] * .22), int(e[1] * .16)), 0, 0, 360, .55, -1, cv2.LINE_AA, 4)
            if s.vel[i] > 2: cv2.line(a, (c[0], c[1]), (c[0], c[1] - int(r * 16 * 7)), .22, max(1, int(r * .9)), cv2.LINE_AA, 4)
        return cv2.GaussianBlur(a, (0, 0), .8), cv2.GaussianBlur(b, (0, 0), 1.0)
LUN = Luneta()


# ---------------------------------------------------------------- dentro del espejo: el asiento de atrás (del revés, como en un espejo)
ENC = [(.02, -.015, 58.), (.045, -.215, 37.), (.0, .05, 50.)]        # encuadres: (centro x, centro y en tangentes, fov vertical)
def dentro_mapa(f, qx, qy, p):
    """qx, qy: tangentes de cada píxel respecto al centro del espejo → tangentes dentro de la vista «dentro» (ya del revés)."""
    a = en('plano', f); x0, y0, fv = [ENC[0][k] + (ENC[1][k] - ENC[0][k]) * a for k in range(3)]; kp = math.tan(rad(fv) / 2) / math.tan(rad(FOV_P) / 2); k0 = 1.75; k = k0 * (kp / k0) ** p
    q = p * p * (3 - 2 * p); return qx * k + x0 * q + .055 * (1 - q), qy * k + y0 * q + .205 * (1 - q)
FOV_P = 6.0                                                         # a esta apertura el cristal del espejo llena la pantalla del móvil


def dentro_img(f, w):
    v = vista('dentro'); r = (0, 0, v.W, v.H); L = dict(w); pil = v.G['piloto'].astype(np.float32); L['piloto'] = np.zeros(3); im = v.mezcla(L, r)
    lum = pil[..., 0]; win = np.clip((lum - .16) / .10, 0, 1); im += pil * (1 - win[..., None]) * np.asarray(w['piloto'], np.float32)
    a, b = LUN.img(f / FPS); a, b = (cv2.resize(z, (v.W, v.H), interpolation=cv2.INTER_LINEAR) for z in (a, b)); g = np.clip(lum, 0, 1); luz = g * (1 - .62 * a) + b * (.35 + g) * .9
    im += (win * luz)[..., None] * np.array([.55, .030, .018], np.float32) * (w['piloto'][0] / 5.2); return im


CEN_ESP = np.array([.0025, -.4121, 1.2798]) - OJO
P_SCR = np.array([(.0574, -.7619, .9639), (-.0968, -.7493, .9606), (-.0877, -.6862, .7797), (.0665, -.6989, .7830)]) - OJO
P_CUA = np.array([(.5464, -.9019, 1.0864), (.2131, -.9166, 1.0777), (.2223, -.8065, .7626), (.5557, -.7918, .7713)]) - OJO
VOL_C = np.array([.3857, -.5579, .8429]) - OJO; VOL_N = np.array([0, .9643, .2648])


def pegar(B, fov, esq, im):                                 # textura en perspectiva
    k = H / 2 / math.tan(rad(fov) / 2); z = esq @ B[2]
    if (z < .05).any(): return None
    p = np.stack([W / 2 + (esq @ B[0]) / z * k, H / 2 - (esq @ B[1]) / z * k], 1)
    if p[:, 0].max() < 0 or p[:, 0].min() > W or p[:, 1].max() < 0 or p[:, 1].min() > H: return None
    h, w = im.shape[:2]; e = np.linalg.norm(p[1] - p[0]) / w
    while e < .55 and min(im.shape[:2]) > 60: im = cv2.pyrDown(im); e *= 2
    h, w = im.shape[:2]; M = cv2.getPerspectiveTransform(np.float32([(0, 0), (w, 0), (w, h), (0, h)]), np.float32(p)); return cv2.warpPerspective(im, M, (W, H), flags=cv2.INTER_LINEAR)


def carretera(f):
    a = os.path.join(DC, f'{f:05d}.png'); im = cv2.imread(a)
    if im is None: return None
    x = im[..., ::-1].astype(np.float32) / 255; return cv2.resize(2e-3 * np.exp(x * math.log(2.5e5)) - 2e-3, (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 400)


def componer(f):
    """Un fotograma en luz lineal."""
    w = luces(f); g, c, r, fov, p = (en(k, f) for k in ('guin', 'cab', 'alab', 'fov', 'portal'))
    ce = CEN_ESP / np.linalg.norm(CEN_ESP); ge, cc = math.degrees(math.atan2(-ce[0], -ce[1])), math.degrees(math.asin(ce[2]))
    if p > 0: q = suave(p); g, c, r, fov = g + (ge - g) * q, c + (cc - c) * q, r * (1 - q), math.exp(math.log(fov) + (math.log(FOV_P) - math.log(fov)) * p)
    v0 = abs(en('guin', f + .5) - en('guin', f)) + abs(en('cab', f + .5) - en('cab', f)); K = int(np.clip(math.ceil(v0 / fov * H / 14), 1, 9)) if p < .02 else 1      # subfotogramas si la cabeza gira deprisa
    im = np.zeros((H, W, 3), np.float32); out_a = np.zeros((H, W), np.float32); me = np.zeros((H, W), np.float32); ms = np.zeros_like(me); mc = np.zeros_like(me); vol = np.zeros((H, W, 4), np.float32); sc = np.zeros_like(im)
    ui = PT.central(en('pulso', f), en('rojo', f), en('verde', f), en('barras', f), round(en('radio', f)), en('aviso', f)); cu = PT.cuadro(en('pulso', f), en('rojo', f))
    for k in range(K):
        u = f + (k + .5) / K * .5 if K > 1 else f; gg, ccab, rr = (g, c, r) if K == 1 else (en('guin', u), en('cab', u), en('alab', u)); B = base(gg, ccab, rr); d = rayos(B, fov)
        usa = [n for n, ok in (('general', gg < 104), ('lado', gg > 52), ('pantalla', fov < 52 and abs(gg - 29.3) < 14 and p < .02), ('retrovisor', fov < 52 and abs(gg - ge) < 12)) if ok]
        capa = np.zeros((H, W, 7), np.float32); peso = np.zeros((H, W), np.float32)
        for n in usa:
            v = vista(n); mx, my = v.mapa(d); rc = v.recorte(mx, my)
            if rc is None: continue
            mx, my = ampliar(np.nan_to_num(mx, nan=-1e4)), ampliar(np.nan_to_num(my, nan=-1e4)); col = pasar(v.mezcla(w, rc), mx, my, rc); m = pasar(np.dstack([v.M[z][rc[1]:rc[3], rc[0]:rc[2]] for z in ('alfa', 'm_espejo', 'm_pantalla', 'm_cuadro')]), mx, my, rc)
            bo = np.minimum(np.minimum(mx, v.W - 1 - mx), np.minimum(my, v.H - 1 - my)); ff = max(6., v.W * .03); a = np.clip(bo / ff, 0, 1) if n != 'general' else (np.clip(bo / 2 + 1, 0, 1)); a = a * a * (3 - 2 * a); capa = capa * (1 - a[..., None]) + np.dstack([col, m]) * a[..., None]
        im += capa[..., :3] / K; out_a += capa[..., 3] / K; me += capa[..., 4] / K; ms += capa[..., 5] / K; mc += capa[..., 6] / K
        if p < .5:
            for esq, tex, mk, br in ((P_SCR, ui, 5, 1.25), (P_CUA, cu, 6, .95)):
                q = pegar(B, fov, esq, tex)
                if q is not None: sc += q * capa[..., mk:mk + 1] * br / K
            # el volante, que gira en su plano
            v = vista('volante'); de = rad(-en('volante', u)); n_ = VOL_N; Kx = np.array([[0, -n_[2], n_[1]], [n_[2], 0, -n_[0]], [-n_[1], n_[0], 0]]); R = np.eye(3) + math.sin(-de) * Kx + (1 - math.cos(de)) * Kx @ Kx; Mh = R + np.outer(VOL_C - R @ VOL_C, n_) / (n_ @ VOL_C)
            mx, my = v.mapa(d @ Mh.T); rc = v.recorte(mx, my)
            if rc is not None:
                mx, my = ampliar(np.nan_to_num(mx, nan=-1e4)), ampliar(np.nan_to_num(my, nan=-1e4)); q = np.dstack([v.mezcla(w, rc), v.M['alfa'][rc[1]:rc[3], rc[0]:rc[2]]]); vol += pasar(q, mx, my, rc, borde=cv2.BORDER_CONSTANT) / K
    B = base(g, c, r); im += sc
    if me.max() > .02:                                      # el cristal del retrovisor
        d = rayos(B, fov); Be = base(ge, cc, 0); z = d @ Be[2]; qx, qy = (d @ Be[0]) / z, (d @ Be[1]) / z; tx, ty = dentro_mapa(f, qx, qy, p); v = vista('dentro'); D_ = dentro_img(f, w)
        mx, my = ampliar(v.W / 2 - tx * v.k - .5), ampliar(v.H / 2 - ty * v.k - .5); q = cv2.remap(D_, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); ref = .84 + .16 * p; m_ = me[..., None] if p < .97 else np.maximum(me[..., None], (p - .97) / .03); im = im * (1 - m_) + q.clip(0) * m_ * ref
    ext = carretera(f) if out_a.min() < .98 and p < .985 else None
    desen = 0.
    if ext is not None:
        ex = .235 * np.array([.96, 1.0, 1.06], np.float32); im += ext * ex * (1 - np.clip(out_a, 0, 1))[..., None]
    foc = en('foco', f)
    if vol[..., 3].max() > .01: im = im * (1 - vol[..., 3:]) + vol[..., :3]
    return im, dict(alfa=out_a, vol=vol[..., 3], fov=fov, p=p)


# ---------------------------------------------------------------- acabado: florecido, desenfoque de sueño, párpados, tono, viñeta y grano
def acabado(im, f, info):
    t = f / FPS; b = en('borroso', f)
    if b > .01: s = 26 * b; q = cv2.resize(im, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); im = cv2.resize(cv2.GaussianBlur(q, (0, 0), s / 4 + .3), (W, H), interpolation=cv2.INTER_CUBIC).clip(0) * min(1, b * 3) + im * (1 - min(1, b * 3))
    q = cv2.resize(np.minimum(im, 14), None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); fl = cv2.GaussianBlur(q, (0, 0), 3) * .5 + cv2.GaussianBlur(q, (0, 0), 11) * .32 + cv2.GaussianBlur(cv2.resize(q, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), (0, 0), 11).repeat(4, 0).repeat(4, 1)[:q.shape[0], :q.shape[1]] * .18 if q.shape[0] % 4 == 0 else cv2.GaussianBlur(q, (0, 0), 11)
    im = im * .90 + cv2.resize(fl, (W, H), interpolation=cv2.INTER_LINEAR) * .16
    L = im @ np.array([.25, .60, .15], np.float32); im = L[..., None] + (im - L[..., None]) * 1.02; im = im * np.array([.985, 1.0, 1.03], np.float32) + np.array([.0004, .0007, .0011], np.float32)
    yy, xx = _vin(); im = im * xx[..., None]
    a_, b_, c_, d_, e_ = 2.51, .03, 2.43, .59, .14; y = np.clip(im * (a_ * im + b_) / (im * (c_ * im + d_) + e_), 0, 1) ** (1 / 2.2)
    pa = en('parp', f)
    if pa < .995:                                           # párpados: dos arcos de sombra roja muy oscura
        ap = pa * 1.25; x = (np.arange(W) - W / 2) / (W / 2); curva = 1 - .34 * x ** 2; Y = np.abs((np.arange(H)[:, None] - H * .50) / (H / 2)); lim = ap * curva[None]; m = np.clip((lim - Y) / (.10 + .12 * pa) + .5, 0, 1); m = m * m * (3 - 2 * m); y = y * m[..., None] + (1 - m[..., None]) * np.array([.030, .006, .005], np.float32)
    r = np.random.default_rng(1000 + f); gr = cv2.GaussianBlur(r.standard_normal((H // 2 + 1, W // 2 + 1)).astype(np.float32), (0, 0), .7); gr = cv2.resize(gr, (W, H), interpolation=cv2.INTER_LINEAR) * 1.5 + r.standard_normal((H, W)).astype(np.float32) * .55
    lu = y.mean(2); return np.clip(y + (gr * (.010 + .012 * np.sqrt(np.clip(lu, 0, 1)) * (1 - lu)))[..., None], 0, 1)


_VI = []
def _vin():
    if not _VI: y, x = np.mgrid[0:H, 0:W].astype(np.float32); q = np.hypot((x - W / 2) / (W * .78), (y - H / 2) / (H * .66)); _VI.append((None, 1 - .42 * np.clip(q, 0, 1.4) ** 2.4))
    return _VI[0]


def foto(f):
    im, info = componer(f); return (acabado(im, f, info)[..., ::-1] * 255 + .5).astype(np.uint8)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == '--fotos':
        d = os.path.join(RAIZ, 'out', 'fotos'); os.makedirs(d, exist_ok=True)
        for t in a[1:]:
            t0 = time.time(); f = int(round(float(t) * FPS)); cv2.imwrite(os.path.join(d, f'{f:05d}.jpg'), foto(f), [1, 93]); print(t, f, f'{time.time() - t0:.1f} s', flush=True)
