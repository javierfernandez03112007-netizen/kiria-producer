"""«Asiento trasero 2» · MONTAJE: lo de dentro (montar.py, con la línea de tiempo nueva) + lo de fuera (blender/cap2.py: movimientos calculados y vistas quietas), en luz lineal, y encima lo que se mueve:
las luces de emergencia a su ritmo, la bruma que encienden los pilotos, la lluvia en 3D, los charcos, el goteo del techo, el cristal mojado de la puerta de delante con sus reflejos, la pantalla que dibuja personas y ella.
Uso: python3 montar2.py --fotos 1.0 8.2 …  |  --trozos [ini fin]  (varios a la vez)  |  --hoja salida.jpg cada ini fin [alto]"""
import json, math, os, subprocess, sys, time
os.environ.setdefault('LINEA', 'linea2.json'); os.environ.setdefault('CARRETERA', 'out/cap2/carretera'); os.environ.setdefault('HORA', '03:12')
import cv2
import numpy as np
RAIZ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, RAIZ)
import montar as M, camino2 as K, pantallas2 as U, tinta
from montar import W, H, PX, D, FPS, N, en, suave, rad, ampliar
O = os.path.join(RAIZ, 'out', 'cap2'); GR = ['pantalla', 'cuadro', 'fuera', 'cielo', 'piloto', 'techo', 'ambar']; DAT = np.load(os.path.join(O, 'datos.npz')) if os.path.exists(os.path.join(O, 'datos.npz')) else None
A3 = lambda *v: np.array(v, np.float32); LUM = A3(.25, .60, .15); fr = lambda t: int(round(t * FPS)); PL = D['planos']; ISALE = fr(D['sale'])
for p in PL: p['i0'], p['i1'] = fr(p['a']), min(N, fr(p['b']))
VISTAS = dict(asiento=['asiento', 'broche'], alfombra=['alfombra', 'barro'], huellas=['suelo', 'arriba', 'huellas'], a=['a_ancha', 'a_cerca'], b=['b_ancha', 'b_cerca', 'b_vuelta'])
def ss(a, b, x): x = np.clip((np.asarray(x, np.float32) - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def claves(f, q): t = f / FPS; return float(np.interp(t, [a for a, _ in q], [b for _, b in q]))


# ---------------------------------------------------------------- las luces en cada instante
COL = dict(pantalla=A3(.8, 1.1, 1.6), cuadro=A3(.6, .8, 1.1), fuera=A3(1.5, 1.7, 2.), cielo=A3(.0105, .0145, .022), piloto=A3(1.5, .07, .045), techo=A3(1.15, .92, .66), ambar=A3(1.9, .70, .075))
def luces(f):
    w = {k: v.copy() for k, v in COL.items()}; am = en('amb', f); w['techo'] *= en('techo', f); w['ambar'] *= am; w['pantalla'] *= (1 - .92 * en('apaga', f)) * (1 + .5 * en('glitch', f)); w['amb'] = am
    if en('dos', f) > .5 and en('preg2', f) < .5: w['pantalla'] = w['pantalla'] * A3(1.6, .75, .62)
    return w
EXPO = [(D['sale'], 1.30), (D['sale'] + .2, 2.3), (D['sale'] + .95, 2.2), (D['sale'] + 1.5, 1.35), (D['asi'] - .6, 1.25), (D['asi'] + .5, .98), (D['alf'] - .1, .98), (D['alf'] + .5, 1.30), (D['retro'], 1.30), (D['hue'], 1.15), (D['golpe'], 1.15), (D['golpe'] + 1.6, 1.95), (D['ven'] + 1.2, 1.75), (D['arb'] - .4, 1.20), (D['vuelta'], 1.20), (D['vuelta'] + .9, 2.5), (D['preg_t'] - .4, 2.4), (D['preg_t'] + .3, 1.2)]


# ---------------------------------------------------------------- de dónde sale cada fotograma: imagen (luz lineal), distancia (z) y qué parte es pantalla
_mv = {}
def _mov(n, i):
    d = os.path.join(O, 'mov', n); a = os.path.join(d, f'{i:03d}.npz')
    if not os.path.exists(a):                               # aún sin calcular: el más cercano (solo para pruebas)
        q = sorted(int(x[:3]) for x in (os.listdir(d) if os.path.isdir(d) else []) if x[3:] == '.npz')
        if not q: return None
        a = os.path.join(d, f'{min(q, key=lambda x: abs(x - i)):03d}.npz')
    if a not in _mv:
        while len(_mv) > 1: _mv.pop(next(iter(_mv)))
        z = np.load(a); _mv[a] = {k: z[k].view(np.float16).astype(np.float32) for k in z.files}
    return _mv[a]
def limpia(x):                                              # puntitos sueltos del cálculo rápido
    y = x.max(2); m = cv2.medianBlur(y, 3); k = y > m * 2.6 + 2e-3; x[k] = np.dstack([cv2.medianBlur(x[..., c], 3) for c in range(3)])[k]; return x
def de_mov(n, i, w):
    q = _mov(n, i)
    if q is None: return None
    im = sum(limpia(q[g] * 1.) * w[g] if g in ('ambar', 'piloto') else q[g] * w[g] for g in GR if g in q and float(np.max(w[g])) > 1e-6); s = cv2.resize(np.sqrt(np.clip(im, 0, None)), (W, H), interpolation=cv2.INTER_CUBIC).clip(0); s = (s + .45 * (s - cv2.GaussianBlur(s, (0, 0), 1.9))).clip(0); z = cv2.resize(cv2.medianBlur(q['z'], 3), (W, H), interpolation=cv2.INTER_NEAREST)
    return s * s, z, cv2.resize(q['m_pantalla'], (W, H), interpolation=cv2.INTER_LINEAR) if 'm_pantalla' in q else None


class Quieta:
    """Una vista calculada una vez, que se vuelve a mirar desde (casi) el mismo sitio: con su distancia, el cambio de sitio de los ojos se nota como en la realidad."""
    def __init__(s, n):
        d = os.path.join(O, 'vistas', n); s.c = json.load(open(os.path.join(d, 'cam.json'))); s.W, s.H = s.c['W'], s.c['H']; s.G = {g: np.load(os.path.join(d, g + '.npy'), mmap_mode='r') for g in GR if os.path.exists(os.path.join(d, g + '.npy'))}; s.z = np.load(os.path.join(d, 'z.npy')).astype(np.float32); s.o = np.array(s.c['ojo'], float); s.B = M.base(s.c['guin'], s.c['cab'], s.c.get('alab', 0)); s.k = s.H / 2 / math.tan(rad(s.c['fov']) / 2)
        a = os.path.join(d, 'm_pantalla.npy'); s.mp = np.load(a).astype(np.float32) if os.path.exists(a) else None; s.zs = cv2.medianBlur(np.minimum(s.z, 60), 5); s.fijo = None; s.n = n; s.dis = s._correa() if n in ('asiento', 'broche') and DAT is not None else None
    def _correa(s):
        """Cuánto se mueve (en píxeles) cada punto de alrededor de la correa entre floja y tensa."""
        P = [(DAT[k] - s.o) @ s.B.T for k in ('correa0', 'correa1')]; p = [np.stack([s.W / 2 + q[:, 0] / q[:, 2] * s.k, s.H / 2 - q[:, 1] / q[:, 2] * s.k], 1) for q in P]; e = 8; h, w = s.H // e, s.W // e; y, x = np.mgrid[0:h, 0:w].astype(np.float32); num, den = np.zeros((h, w, 2), np.float32), np.full((h, w), 1e-3, np.float32); r = .055 * s.k
        for a, b in zip(p[0][::2], p[1][::2]): g = np.exp(-((x * e - a[0]) ** 2 + (y * e - a[1]) ** 2) / (2 * r * r)); num += g[..., None] * (b - a).astype(np.float32); den += g
        q = num / den[..., None]; m = np.zeros((h, w), np.float32); cv2.polylines(m, [np.int32(p[0] / e)], False, 1., max(2, int(.10 * s.k / e))); m = cv2.GaussianBlur(m, (0, 0), .035 * s.k / e); return q * np.clip(m * 1.3, 0, 1)[..., None], e
    def luz(s, w):
        """Suma de luces; lo que no cambia se guarda."""
        c = tuple(np.round(np.concatenate([w[g] for g in ('cuadro', 'fuera', 'cielo', 'piloto', 'techo', 'pantalla')]), 4))
        if s.fijo is None or s.fijo[0] != c: s.fijo = (c, sum(s.G[g].astype(np.float32) * w[g] for g in s.G if g != 'ambar' and float(np.max(w[g])) > 1e-6))
        return s.fijo[1] + s.G['ambar'].astype(np.float32) * w['ambar'] if w['amb'] > .004 else s.fijo[1]
    def mapa(s, ojo, B, fov, resp=0.):
        d = M.rayos(B, fov); o = np.asarray(ojo, float) - s.o; c = [d @ s.B[i] for i in range(3)]; oo = [o @ s.B[i] for i in range(3)]; z = None; mx = s.W / 2 + c[0] / c[2] * s.k - .5; my = s.H / 2 - c[1] / c[2] * s.k - .5; t = None
        for _ in range(3):
            zz = cv2.remap(s.zs, np.clip(mx, 0, s.W - 1).astype(np.float32), np.clip(my, 0, s.H - 1).astype(np.float32), cv2.INTER_LINEAR); t = (zz - oo[2]) / np.maximum(c[2], .05); Z = np.maximum(oo[2] + t * c[2], .05); mx = s.W / 2 + (oo[0] + t * c[0]) / Z * s.k - .5; my = s.H / 2 - (oo[1] + t * c[1]) / Z * s.k - .5
        zf = cv2.remap(s.zs, np.clip(mx, 0, s.W - 1).astype(np.float32), np.clip(my, 0, s.H - 1).astype(np.float32), cv2.INTER_LINEAR); t = (zf - oo[2]) / np.maximum(c[2], .05)          # la distancia es la del punto que se pinta (en los bordes, lo que se destapa es del fondo)
        if resp and s.dis is not None: q, e = s.dis; v = cv2.remap(q, (mx / e).astype(np.float32), (my / e).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT); mx, my = mx - v[..., 0] * resp, my - v[..., 1] * resp
        return ampliar(mx), ampliar(my), ampliar(t)
_qt = {}
def quieta(n):
    if n not in _qt:
        if not os.path.exists(os.path.join(O, 'vistas', n, 'cam.json')): return None
        _qt[n] = Quieta(n)
    return _qt[n]
def de_vista(est, ojo, B, fov, w, resp):
    im = z = mp = None
    for n in VISTAS[est]:
        v = quieta(n)
        if v is None: continue
        mx, my, t = v.mapa(ojo, B, fov, resp); dentro = np.minimum(np.minimum(mx, v.W - 1 - mx), np.minimum(my, v.H - 1 - my)); a = ss(0, v.W * .04, dentro) if im is not None else np.ones((H, W), np.float32)
        if a.max() < .01: continue
        x0, x1, y0, y1 = int(max(0, mx.min() - 4)), int(min(v.W, mx.max() + 5)), int(max(0, my.min() - 4)), int(min(v.H, my.max() + 5)); L = v.luz(w)[y0:y1, x0:x1]; q = cv2.remap(np.sqrt(L.clip(0)), mx - x0, my - y0, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).clip(0) ** 2; m = cv2.remap(v.mp[y0:y1, x0:x1], mx - x0, my - y0, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT) if v.mp is not None else np.zeros((H, W), np.float32)
        if im is None: im, z, mp = q, t, m
        else: im = im * (1 - a[..., None]) + q * a[..., None]; mp = mp * (1 - a) + m * a; z = np.where(a > .5, t, z)
    return None if im is None else (im, z, mp)


# ---------------------------------------------------------------- la bruma: lo que alumbran las lámparas en el aire (integral de verdad a lo largo de cada rayo)
LAMP = [('piloto', (-.72, 2.52, .86), 1.), ('piloto', (.72, 2.52, .86), 1.), ('ambar', (-.80, 2.45, .79), .9), ('ambar', (.80, 2.45, .79), .9), ('ambar', (-.92, -2.15, .76), 1.1), ('ambar', (.92, -2.15, .76), 1.1), ('ambar', (-1.05, -.62, 1.045), .35), ('ambar', (1.05, -.62, 1.045), .35), ('fuera', (-.65, -3.4, .55), 1.6), ('fuera', (.65, -3.4, .55), 1.6), ('fuera', (0., -7., .7), 5.), ('fuera', (0., -14., 1.1), 9.), ('techo', (-.78, .70, 1.15), .35)]
NIE = dict(piloto=A3(.0042, .00018, .00011), ambar=A3(.0030, .00108, .00011), fuera=A3(.0014, .0016, .0019), techo=A3(.0012, .00095, .00065))
def bruma(f, im, z, ojo, B, fov, w):
    d = M.rayos(B, fov).astype(np.float32); n = np.linalg.norm(d, axis=-1); zg = cv2.resize(np.minimum(z, 90), (d.shape[1], d.shape[0]), interpolation=cv2.INTER_AREA); s = zg * n; g = np.zeros((*s.shape, 3), np.float32); td = en('techo', f)
    for gr, p, k in LAMP:
        k *= dict(ambar=w['amb'], techo=td * (en('p_td', f) if gr == 'techo' else 1)).get(gr, 1.)
        if k < 1e-3: continue
        v = A3(*p) - ojo.astype(np.float32); t0 = (d @ v) / n; h = np.sqrt(np.maximum((v ** 2).sum() - t0 ** 2, .0036)); g += ((np.arctan((s - t0) / h) + np.arctan(t0 / h)) / h * k)[..., None] * NIE[gr]
    u = d / n[..., None]; te = velo(f, u); g = g * te[..., None] + (1 - np.exp(-.030 * s))[..., None] * A3(.0016, .0022, .0032) * (.75 + .5 * te[..., None]); return im * np.exp(-.030 * np.minimum(z, 90))[..., None] + ampliar(cv2.GaussianBlur(g, (0, 0), 1.3))
_ve = []
def velo(f, u):                                             # la lluvia de lejos, que se ve en lo que alumbran las lámparas
    if not _ve: r = np.random.default_rng(8); q = r.random((1024, 1024)).astype(np.float32) ** 14; q = cv2.GaussianBlur(np.tile(q, (3, 1)), (1, 0), 0) if False else cv2.blur(np.tile(q, (3, 1)), (1, 61))[1024:2048]; q = cv2.GaussianBlur(q, (0, 0), .7); _ve.append((q / q.mean()).clip(0, 3.2))
    a = np.degrees(np.arctan2(-u[..., 0], -u[..., 1])); c = np.degrees(np.arcsin(np.clip(u[..., 2], -1, 1))); T = _ve[0]; o = 0
    for e, v in ((9., 210.), (15., 150.)): o = o + cv2.remap(T, ((a * e) % 1024).astype(np.float32), ((-c * e * .62 - f / FPS * v * e * .62) % 1024).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
    return .55 + .225 * o


# ---------------------------------------------------------------- lluvia en 3D, charcos y goteo: trazos con su largo real (1/60 s), tapados por lo que haya delante
CAJA = np.array([5.2, 5.2, 4.2]); _r = np.random.default_rng(3); NG = 2300; GOTA = _r.random((NG, 3)) * CAJA; VEL = np.stack([_r.normal(.5, .12, NG), _r.normal(.35, .12, NG), -_r.uniform(7.2, 9.2, NG)], 1); FUER = _r.uniform(.5, 1.25, NG)
FOCOS = [(g, np.array(p), k) for g, p, k in LAMP if g != 'fuera'] + [('fuera', np.array([0., -4., .6]), 6.), ('techo', np.array([-.93, .95, .36]), .6)]
BRI = dict(piloto=A3(.60, .030, .018), ambar=A3(.60, .22, .023), fuera=A3(.36, .42, .50), techo=A3(.52, .41, .29))
def alumbra(P, V, w, td):
    """Luz de cada gota: lámparas cerca, y mucho más si la gota está entre la lámpara y el ojo."""
    c = np.tile(A3(.0035, .0045, .0060), (len(P), 1)); u = V / np.linalg.norm(V, axis=1, keepdims=True)
    for g, p, k in FOCOS:
        k = k * dict(ambar=w['amb'], techo=td).get(g, 1.)
        if k < 1e-3: continue
        q = P - p; r2 = (q ** 2).sum(1); co = np.clip(-(q * u).sum(1) / np.sqrt(r2), -1, 1); c += (k / (r2 + .12) * (.16 + 1.5 * np.clip((co + 1) / 2, 0, 1) ** 12))[:, None] * BRI[g]
    return c
MAXL = .9
def lluvia(f, im, z, pose0, pose1, w):
    (o0, B0, fo0), (o1, B1, fo1) = pose0, pose1; t = f / FPS; td = en('techo', f) * en('p_td', f); lz, cer = np.zeros((H, W, 3), np.uint8), np.zeros((H, W, 3), np.uint8); k0, k1 = (H / 2 / math.tan(rad(x) / 2) for x in (fo0, fo1)); seg = []
    def trazos(P0, P1, c, gr=.0021, cor=(0, 0, 0)):
        a = (P0 - o0) @ B0.T; b = (P1 - o1) @ B1.T; ok = (a[:, 2] > .42) & (b[:, 2] > .42); a, b, c = a[ok], b[ok], c[ok]
        if not len(a): return
        p = np.stack([W / 2 + a[:, 0] / a[:, 2] * k0, H / 2 - a[:, 1] / a[:, 2] * k0], 1); q = np.stack([W / 2 + b[:, 0] / b[:, 2] * k1, H / 2 - b[:, 1] / b[:, 2] * k1], 1); m = (p + q) / 2; dz = (a[:, 2] + b[:, 2]) / 2; en_ = (m[:, 0] > 0) & (m[:, 0] < W - 1) & (m[:, 1] > 0) & (m[:, 1] < H - 1); p, q, m, dz, c = p[en_], q[en_], m[en_], dz[en_], c[en_]; ok = z[m[:, 1].astype(int), m[:, 0].astype(int)] > dz; an = gr / dz * (k0 + k1) / 2; L = np.maximum(np.linalg.norm(q - p, axis=1), 1.)
        for i in np.nonzero(ok)[0]: g = max(1., an[i]); e = c[i] * min(1., an[i]) * min(1., 90. / L[i] + .25) / MAXL * 255; [cv2.line(cer if dz[i] < .92 else lz, tuple(np.int32((m[i] + (p[i] - m[i]) * a_) * 16)), tuple(np.int32((m[i] + (q[i] - m[i]) * a_) * 16)), tuple(float(min(255, x * b_)) for x in e), max(1, int(round(g * c_))), cv2.LINE_AA, 4) for a_, b_, c_ in ((1., .42, .7), (.72, .75, 1.), (.40, 1., 1.))]
    ce = o0 + B0[2] * 1.6; q = (GOTA + VEL * t - ce + CAJA / 2) % CAJA + ce - CAJA / 2; fuera = ~((np.abs(q[:, 0]) < .93) & (q[:, 1] > -2.3) & (q[:, 1] < 2.45) & (q[:, 2] < 1.47)) & (q[:, 2] > .0); q, v, k = q[fuera], VEL[fuera], FUER[fuera]; trazos(q, q + v / 60, alumbra(q, q - o0, w, td) * k[:, None])
    if td > .02:                                            # gotea del canto del techo sobre la puerta abierta
        r = np.random.default_rng(5); y = r.uniform(.12, 1.02, 16); per = r.uniform(.42, 1.1, 16); fa = r.random(16); u = (t / per + fa) % 1 * per; h = 1.40 - 4.9 * u ** 2; P = np.stack([-.775 - .02 * np.sin(y * 30), y, h], 1); ok = h > .30; P, u = P[ok], u[ok]; trazos(P, P - np.stack([0 * u, 0 * u, 9.8 * u / 60 + .004], 1), alumbra(P, P - o0, w, td) * 1.6, .0030)
    r = np.random.default_rng(77); ne = 520; x, y, fa = r.uniform(-3.3, -.95, ne), r.uniform(-1.6, 3.2, ne), r.random(ne) * .55; u = (t + fa) % .55; vez = np.floor((t + fa) / .55); x, y = -3.3 + (x + 3.3 + vez * .731) % 2.35, -1.6 + (y + 1.6 + vez * 1.137) % 4.8; ok = u < .16          # aros en el suelo mojado
    if B0[2][2] < -.12 and ok.any():
        x, y, u = x[ok], y[ok], u[ok]; Pc = np.stack([x, y, 0 * x], 1); a = (Pc - o0) @ B0.T; c = alumbra(Pc, Pc - o0, w, td); an = np.linspace(0, 2 * np.pi, 15)
        for i in np.nonzero((a[:, 2] > .7) & (a[:, 2] < 5.5))[0]:
            R = .006 + .22 * u[i]; q = (np.stack([x[i] + R * np.cos(an), y[i] + R * np.sin(an), 0 * an], 1) - o0) @ B0.T; p = np.stack([W / 2 + q[:, 0] / q[:, 2] * k0, H / 2 - q[:, 1] / q[:, 2] * k0], 1); m = p.mean(0)
            if 0 <= m[0] < W and 0 <= m[1] < H and z[int(m[1]), int(m[0])] > a[i, 2] - .06: cv2.polylines(lz, [np.int32(p * 16)], False, tuple(float(min(255, v)) for v in c[i] * 1.1 * (1 - u[i] / .16) / MAXL * 255), 1, cv2.LINE_AA, 4)
    im = im + cv2.GaussianBlur(lz, (0, 0), .8).astype(np.float32) / 255 * MAXL
    if cer.any(): p = cv2.resize(cer, (W // 2, H // 2), interpolation=cv2.INTER_AREA).astype(np.float32); im = im + cv2.resize(cv2.GaussianBlur(p, (0, 0), 3.4) * .62 + cv2.GaussianBlur(p, (0, 0), 1.5) * .10, (W, H)) / 255 * MAXL          # las que pasan pegadas a la cara no se ven nítidas
    return im


# ---------------------------------------------------------------- el cristal mojado de la puerta de delante: gotas, regueros, enfoque y lo que se refleja (tú, y quien haya detrás)
ESC = 3600; Y0, Z0, AN_, AL_ = -.75, 1.0, .97, .43; CO26 = 1.11                # píxeles por metro del lienzo; z se estira porque el cristal está inclinado
class Cristal:
    def __init__(s):
        s.c = DAT['cristal']; s.w, s.h = int(AN_ * ESC), int(AL_ * ESC * CO26 * .92); r = np.random.default_rng(21); s.L = np.zeros((s.h, s.w, 3), np.float32); n = 2600; x, y = r.uniform(0, s.w, n), r.uniform(0, s.h, n); R = (.55 + 2.6 * r.random(n) ** 3.4) * ESC / 1000
        for i in np.argsort(R): s.gota(s.L, x[i], y[i], R[i], r.uniform(1., 1.35), r.uniform(-.25, .25))
        h = DAT['contorno']; p = np.stack([(h[:, 0] - Y0) * ESC, s.h - (h[:, 1] - Z0) * ESC * CO26], 1); s.m = np.zeros((s.h, s.w), np.float32); cv2.fillPoly(s.m, [np.int32(p)], 1.); s.r = [(r.uniform(.03, .95) * s.w, r.uniform(.05, .17) * ESC, r.random() * 9, r.uniform(1.9, 3.1) * ESC / 1000, r.uniform(0, 6)) for _ in range(26)]; n = np.array([-1., 2 * 0, 0]); q = s.c; s.n0 = lambda y, z: (lambda v: v / np.linalg.norm(v))(np.array([-1., q[1] + 2 * q[3] * y + q[5] * z, q[2] + 2 * q[4] * z + q[5] * y]))
    def gota(s, L, x, y, r, al=1.1, inc=0.):
        x0, x1, y0, y1 = int(max(0, x - r - 2)), int(min(s.w, x + r + 3)), int(max(0, y - r * al - 2)), int(min(s.h, y + r * al + 3))
        if x1 <= x0 or y1 <= y0: return
        v, u = np.mgrid[y0:y1, x0:x1].astype(np.float32); u, v = (u - x + inc * (v - y)) / r, (v - y) / (r * al); d = np.hypot(u, v); m = np.clip((1 - d) * r * .55 + .3, 0, 1); q = L[y0:y1, x0:x1]; q[:] = q * (1 - m[..., None]) + np.dstack([u, v, np.ones_like(u)]) * m[..., None]
    def lienzo(s, t):
        L = s.L.copy()
        for x, v, fa, r, on in s.r:                        # regueros: bajan a tirones y dejan el camino limpio con gotitas
            u = (t + fa) * v / ESC; Lz = s.h * 1.25; p = ((t + fa) * v * .55 + .30 * v * (np.floor((t + fa) * .8) + ss(.35, .75, ((t + fa) * .8) % 1))) % Lz; cam = lambda y: x + 9 * np.sin(y * .011 + on) + 4 * np.sin(y * .031 + 2 * on); y0 = max(0, int(p - 900)); y1 = int(min(s.h, p))
            if y1 > y0 + 4:
                yy = np.arange(y0, y1); xx = cam(yy); a = int(r * 1.05); cols = np.clip(xx.astype(int)[:, None] + np.arange(-a, a + 1)[None], 0, s.w - 1); q = L[yy[:, None], cols]; k = (.15 + .85 * ss(0, 1, 1 - (yy - y0) / max(1, p - y0)))[:, None, None].astype(np.float32); L[yy[:, None], cols] = q * k
                for j in range(5): yj = p - 60 - j * 120 - 37 * ((j * 7 + int(on * 9)) % 3); 
                for j in range(6): yj = np.floor(p / 170) * 170 - j * 170 + 40; s.gota(L, float(cam(yj)), yj, r * (.28 + .10 * ((j * 5) % 3)), 1.25) if yj > 0 else None
            s.gota(L, float(cam(p)), p, r, 1.55)
        return L
_cr = []
def cristal(f, im, z, ojo, B, fov, w, foco):
    if DAT is None or ojo[0] > -.8 or ojo[1] > 1.6 or en('p_td', f) > .6: return im
    if not _cr: _cr.append(Cristal())
    C = _cr[0]; d = M.rayos(B, fov).astype(np.float32); c = C.c; t = np.full(d.shape[:2], .4, np.float32); X = lambda y, z_: c[0] + c[1] * y + c[2] * z_ + c[3] * y * y + c[4] * z_ * z_ + c[5] * y * z_
    for _ in range(6): P = [ojo[i] + d[..., i] * t for i in range(3)]; F = P[0] - X(P[1], P[2]); dF = d[..., 0] - (c[1] + 2 * c[3] * P[1] + c[5] * P[2]) * d[..., 1] - (c[2] + 2 * c[4] * P[2] + c[5] * P[1]) * d[..., 2]; t = np.clip(t - F / np.where(np.abs(dF) < .05, .05, dF), .02, 6)
    y, zz = ojo[1] + d[..., 1] * t, ojo[2] + d[..., 2] * t; ok = (d[..., 0] > .02).astype(np.float32); mx, my = (y - Y0) * ESC, C.h - (zz - Z0) * ESC * CO26; m = cv2.remap(C.m, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_LINEAR) * ok
    if m.max() < .02: return im
    MX, MY, T_ = ampliar(mx), ampliar(my), ampliar(t); m = (ampliar(m) * ss(.045, .075, z - T_)).clip(0, 1); foco = float(np.clip(foco, 0, 1)); m = ss(.22, .78, cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.2 + 3.6 * min(1, foco * 2.5) * (ojo[1] > .05 and fov > 34))); L = C.lienzo(f / FPS); k = H / 2 / math.tan(rad(fov) / 2); td = en('techo', f)
    # lo de dentro, desenfocado cuando los ojos están en el cristal
    if foco > .03: s_ = .0040 * k * foco; q = cv2.resize(im, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); q = cv2.resize(cv2.GaussianBlur(q, (0, 0), max(.4, s_ / 2)), (W, H), interpolation=cv2.INTER_LINEAR); im = im * (1 - m[..., None] * min(1, foco * 2)) + q * m[..., None] * min(1, foco * 2)
    if ojo[1] > .05 and f / FPS > D['vuelta']: im = im * (1 - (m * .86 * foco)[..., None])
    e = 1 if foco > .5 else 4; qx, qy = (MX, MY) if e == 1 else (mx.astype(np.float32), my.astype(np.float32)); h_, w_ = qx.shape; G = cv2.remap(L, qx, qy, cv2.INTER_LINEAR if e == 1 or fov < 30 else cv2.INTER_AREA); nx, ny, g = G[..., 0], G[..., 1], G[..., 2]
    ch = cv2.resize(im, (W // 4, H // 4), interpolation=cv2.INTER_AREA); ch = cv2.GaussianBlur(ch, (0, 0), 9); yy, xx = np.mgrid[0:h_, 0:w_].astype(np.float32) * (1 if e == 1 else 4) / 4; R = .34 * W / 4; rr = nx ** 2 + ny ** 2; go = cv2.remap(ch, xx - nx * R, yy - ny * R * 1.2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT) * (1.18 - .75 * ss(.35, 1., rr))[..., None]
    go = go + (ss(.25, .95, ny) * (1 - ss(.75, 1.05, rr)))[..., None] * (A3(.010, .014, .020) + td * A3(.020, .016, .011)) + (ss(.34, .02, np.hypot(nx + .32, ny + .40)))[..., None] * (A3(.020, .026, .034) + td * A3(.10, .08, .055)) + (ss(.35, .9, nx) * (1 - ss(.80, 1.05, rr)))[..., None] * A3(.30, .11, .011) * w['amb'] * .55
    al = g * (.90 if e == 1 else .62); lay = np.dstack([go * al[..., None], al]).astype(np.float32); s_ = .0021 * k * (1 - foco) / e
    if s_ > .4: q = max(1, int(s_ / 6)); lay = cv2.GaussianBlur(lay, (0, 0), s_) if q == 1 else cv2.resize(cv2.GaussianBlur(cv2.resize(lay, None, fx=1 / q, fy=1 / q, interpolation=cv2.INTER_AREA), (0, 0), s_ / q), (w_, h_), interpolation=cv2.INTER_LINEAR)
    if e == 4: lay = np.dstack([ampliar(lay[..., i]) for i in range(4)])
    m_ = m[..., None]; im = im * (1 - lay[..., 3:] * m_) + lay[..., :3] * m_
    return im + reflejo(f, ojo, d, C, y, zz, w, foco, k) * m_
def reflejo(f, ojo, d, C, y, zz, w, foco, k):
    """El cristal como espejo tenue: cielo y árboles, tu silueta y, un golpe de luz, alguien justo detrás. (Licencia: el cristal refleja como si estuviera casi derecho; inclinado de verdad, a ella se la vería a la altura de tu cintura.)"""
    n = A3(-1., 0., .225); n /= np.linalg.norm(n); p0 = np.array([X_(C.c, .10, 1.27), .10, 1.27]); u = d / np.linalg.norm(d, axis=-1, keepdims=True); co = np.abs(u @ n); r = u - 2 * (u @ n)[..., None] * n; o = ojo - 2 * ((ojo - p0) @ n) * n; R = .080 + .60 * (1 - np.clip(co, 0, 1)) ** 4; el = r[..., 2]; az = np.arctan2(r[..., 1], -r[..., 0])
    cop = .20 + .09 * np.sin(az * 9 + 1) + .05 * np.sin(az * 23 + 2) + .030 * np.sin(az * 57); cie = ss(cop - .03, cop + .05, el); E = (cie * (.36 + .16 * np.clip(el, 0, 1)))[..., None] * A3(.62, .80, 1.12) + (ss(-.8, .12, el) * (1 - cie) * .20)[..., None] * A3(.70, .88, 1.08) + (w['amb'] * ss(.85, -.55, el))[..., None] * A3(.30, .112, .0115)
    def plano(c):                                           # corte con un plano vertical que mira al reflejo del ojo: a la derecha y hacia arriba, en metros
        v = np.asarray(c, float) - o; v[2] = 0; v /= np.linalg.norm(v); s = ((np.asarray(c) - o) @ v) / np.maximum(r @ v.astype(np.float32), 1e-3); P = o + r * s[..., None]; de = np.cross(v, [0, 0, 1.]); return (P - c) @ de, P[..., 2] - c[2], (r @ v.astype(np.float32) > .05)
    q = ella_ref(f); o_ = E * R[..., None]
    if q > .003:
        x, z_, del_ = plano(ELLA_P); t = M.dibujo('c2_reflejo')
        if 'c2' not in _er or abs(_er['c2'][0] - w['amb']) > .04: L = t.pintar(dict(pantalla=np.zeros(3), cuadro=np.zeros(3), fuera=np.array([.55, .70, .95]), cielo=np.zeros(3), piloto=np.array([2.6, .95, .10]) * (.12 + .5 * w['amb'])), tela=(.62, .70, .84)); v = np.percentile(L[..., :3].max(-1)[L[..., 3] > .5], 96) + 1e-6; E_ = M.espectro(L, t.W / 1000, 1., (.75, 1.10), .30); _er['c2'] = (w['amb'], np.dstack([L[..., :3] / v * .30 + E_[..., :3] * 1.05, np.maximum(L[..., 3] * .90, E_[..., 3])]).astype(np.float32))
        L = _er['c2'][1]; kd = t.H / 2 / math.tan(rad(t.c['fov']) / 2); di = 1.03; cx, cy = t.W * .47, t.H * .30; G = cv2.remap(L, (cx - x / di * kd).astype(np.float32), (cy - z_ / di * kd).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT) * (del_ * q * ss(-.62, -.34, z_))[..., None].astype(np.float32); o_ = o_ * (1 - G[..., 3:].clip(0, 1)) + G[..., :3] * .26
    x, z_, del_ = plano((ojo[0] - .03, ojo[1], ojo[2])); tu = silueta(x / .88, (z_ + .115) / .88) * del_; bor = np.clip(tu - cv2.GaussianBlur(tu.astype(np.float32), (0, 0), 4), 0, 1); o_ = o_ * (1 - .97 * tu[..., None]) + (bor * (.25 + 1.6 * w['amb']))[..., None] * A3(.0105, .0042, .0012)
    s_ = .0030 * k / PX * (1 - foco); o_ = cv2.GaussianBlur(o_.astype(np.float32), (0, 0), s_) if s_ > .4 else o_; return ampliar(o_)
def silueta(x, z):
    """Cabeza con orejas y pelo corto, cuello y hombros de un hombre visto de frente (metros, con el cero en los ojos)."""
    an = np.arctan2(x, z); pe = (.0014 * np.sin(an * 11 + 1) + .0008 * np.sin(an * 29 + 2) + .0006 * np.sin(an * 67 + 5 * np.sin(an * 5))) * ss(.02, .08, z); ab = np.abs(x); ca = (np.hypot(x / (.076 - .10 * np.clip(-z - .045, 0, .09)), (z - .004) / .121) - 1) * .080 - pe; ore = (np.hypot((ab - .078) / .010, (z + .014) / .031) - 1) * .012; cu = np.maximum(ab - .052 - np.clip(-z - .135, 0, 1) * .42, z + .06)
    ho = np.maximum(z + .186 + 1.9 * np.maximum(ab - .05, 0) ** 1.6, ab - .235); m = np.stack([ca, ore, cu, ho]); q = m.min(0); dd = q - .006 * np.log(np.exp(-(m - q) / .006).sum(0)); return ss(.004, -.004, dd)
_er = {}; ELLA_P = np.array([-1.62, -.125, 1.425])
def X_(c, y, z): return c[0] + c[1] * y + c[2] * z + c[3] * y * y + c[4] * z * z + c[5] * y * z
# cuándo se la ve (tres veces, medio segundo, y solo mientras giras la cabeza): en la cuneta, al rodear el coche · por la ventanilla, al cerrar de un portazo · detrás de ti, en un golpe de luz naranja
def pulso(t): return D['ambar0'] + math.ceil((t - D['ambar0']) * 1.45) / 1.45          # el primer golpe de luz naranja a partir de t
T_ELLA = pulso(D['ella'] - .45)
def _rato(f, a, b, c, d): t = f / FPS; return float(ss(a, b, t) * (1 - ss(c, d, t)))
def ella_ref(f): return _rato(f, T_ELLA - .02, T_ELLA + .06, T_ELLA + .40, T_ELLA + .62)
def tapa(z, S, k=.10): return cv2.GaussianBlur(ss(-k, .02, cv2.medianBlur(np.minimum(z, 40), 5) - S), (0, 0), 1.6)
CUN = (ISALE + 69, ISALE + 74, ISALE + 85, ISALE + 90); CUN_P = np.array([-2.10, -4.6, 0.])
def cuneta(f, im, z, ojo, B, fov, w):
    """De pie en la cuneta, en lo que alumbran los faros: por allí llegan las huellas. Solo mientras giras la cabeza al rodear el coche."""
    q = M._sube(f, *CUN) * .86
    if q < .004: return im
    if 'cu' not in _er:
        a = cv2.imread(os.path.join(M.LU, 'pie0.png'), -1).astype(np.float32) / 255; j = json.load(open(os.path.join(M.LU, 'pie0.json'))); g = (a[..., 2::-1] ** 2.2) @ LUM; al = a[..., 3] * ss(1., .80, np.linspace(0, 1, len(a)))[:, None]; can = np.clip(al - np.roll(cv2.GaussianBlur(al, (0, 0), 5), 11, 1), 0, 1); piel = ss(.35, .60, g); _er['cu'] = (np.dstack([(.040 + g * .20 + piel * .10 + can * .10)[..., None] * A3(.90, .98, 1.06) * al[..., None], al * .96]).astype(np.float32), 1.62, j['asp'])          # pálida, con el canto que da a los faros un poco más claro
    L, alto, asp = _er['cu']; v = CUN_P - ojo; v[2] = 0; v /= np.linalg.norm(v); d = M.rayos(B, fov).astype(np.float32); s = ((CUN_P - ojo) @ v) / np.maximum(d @ v.astype(np.float32), 1e-3); P = ojo + d * s[..., None] - CUN_P; x = P @ np.cross(v, [0, 0, 1.]); h, w_ = L.shape[:2]
    G = cv2.GaussianBlur(L, (0, 0), 3.2); G = cv2.remap(G, ampliar((.5 + x / (alto * asp)) * w_), ampliar((1 - P[..., 2] / alto) * h), cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT); G = cv2.GaussianBlur(G, (0, 0), 1.7) * (tapa(z, ampliar(s * (d @ B[2].astype(np.float32))), .3) * q)[..., None]; a = np.clip(G[..., 3:], 0, 1); return im * (1 - a) + G[..., :3].clip(0) * (1 - .25 * w['amb'])
CAB_L = np.array([-.373, .910, 1.144]); CAB_V = np.array([-.400, .800, 1.125])
def sentada(f, im, z, ojo, B, fov, w, i0):
    """Cierras de un portazo y, un instante, por la ventanilla mojada: hay alguien sentado, con la cabeza caída, donde no había nadie."""
    q = M._sube(f, i0 + 17, i0 + 21, i0 + 26, i0 + 31) * .92
    if q < .004 or not os.path.exists(os.path.join(M.LU, 'c2_luneta', 'dibujo.npz')): return im
    t = M.dibujo('c2_luneta'); lo = np.array(t.c['loc']); Bc = M.base(t.c['guin'], t.c['cab'], 0); kd = t.H / 2 / math.tan(rad(t.c['fov']) / 2); h = (CAB_L - lo) @ Bc.T; hx, hy = t.W / 2 + h[0] / h[2] * kd, t.H / 2 - h[1] / h[2] * kd
    if 'lu' not in _er: L = t.pintar(dict(pantalla=np.array([1.4, 1.2, .95]), cuadro=np.array([.9, .8, .6]), fuera=np.array([1.2, 1., .75]), cielo=np.zeros(3), piloto=np.array([.10, .02, .01]))); v = np.percentile(L[..., :3].max(-1)[L[..., 3] > .5], 97) + 1e-6; _er['lu'] = np.dstack([L[..., :3] / v * .085, L[..., 3] * .94]).astype(np.float32) * .40 + M.espectro(L, t.W / 1000, 1., (.40, .80), .30) * .75
    d = M.rayos(B, fov).astype(np.float32); s = ((CAB_V - ojo) @ Bc[2]) / np.maximum(d @ Bc[2].astype(np.float32), 1e-3); P = ojo + d * s[..., None] - CAB_V; x, y = P @ Bc[0], P @ Bc[1]; G = cv2.remap(_er['lu'], ampliar(hx + x / h[2] * kd), ampliar(hy - y / h[2] * kd), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    G = cv2.GaussianBlur(G, (0, 0), 1.6) * (tapa(z, ampliar(s * (d @ B[2].astype(np.float32)))) * q)[..., None]; a = np.clip(G[..., 3:], 0, 1); return im * (1 - a) + G[..., :3].clip(0)


# ---------------------------------------------------------------- la pantalla del coche
SCR0 = M.P_SCR + M.OJO
def SCR(y):                                                 # desde el lado del copiloto, el marco tapa el canto de la pantalla (más cuanto más adelante estás): todo cabe en lo que se ve
    k = float(np.interp(y, [-.25, .12, .40], [.885, .950, 1.])); return np.stack([SCR0[0], SCR0[0] + (SCR0[1] - SCR0[0]) * k, SCR0[3] + (SCR0[2] - SCR0[3]) * k, SCR0[3]])
def pantalla(f):
    k = en('preg2', f); ap = en('apaga', f); t = f / FPS; b = None
    if k < .999: no = en('nadie', f) > .5; do = en('dos', f); b = U.ve(en('varb', f), en('vlin', f), en('vper', f), t, en('andar', f), do, 1 if t > D['dos_t'] + .9 else 0, en('glitch', f), 0 if no else 2 if do > .5 else 1, .5 + .5 * math.sin(t * 9) if do > .5 else 0., f, tu=0. if no else 1.)
    if k > .001: q = U.pregunta2(k, en('pa', f), en('pb', f), en('pbr', f)); b = q if b is None else b * (1 - k) + q * k
    return b * (1 - ap) + ap * A3(.0012, .0016, .0024)


def postura(f): return np.array([en('ox', f), en('oy', f), en('oz', f)]), M.base(en('g2', f), en('c2', f), en('r2', f)), en('f2', f)
def respira(f):                                             # la correa: respira y, en «tirante», pega un tirón
    t = f / FPS - D['asi']; s9 = D['S'][9] - D['asi']; return .9 * (.5 - .5 * math.cos(2 * math.pi * t / 3.2)) + 1.5 * float(ss(s9 - .02, s9 + .12, t) * (1 - .45 * ss(s9 + .3, s9 + 1.6, t)))
def fuera(f):
    """Un fotograma de fuera del coche, en luz lineal."""
    i = min(N - 1, int(f)); p = next(q for q in PL if q['i0'] <= i < q['i1'] or q is PL[-1]); j = PL.index(p); ojo, B, fov = postura(f); w = luces(f); MZ = 5; r = None
    if p['t'] == 'mov': r = de_mov(p['n'], i - p['i0'], w)
    else:
        r = de_vista(p['n'], ojo, B, fov, w, respira(f) if p['n'] == 'asiento' else 0.); a = (i - p['i0'] + 1) / (MZ + 1); b = (p['i1'] - i) / (MZ + 1)
        for k, q, x in ((a, PL[j - 1], -1), (b, PL[j + 1] if j + 1 < len(PL) else None, 0)):
            if k < 1 and q is not None and q['t'] == 'mov':
                m = de_mov(q['n'], q['i1'] - q['i0'] - 1 if x else 0, w)
                if m is not None and r is not None: k = k * k * (3 - 2 * k); r = (r[0] * k + m[0] * (1 - k), r[1], r[2])
        if r is not None and a > 0:                         # al parar la cabeza, los ojos tardan un momento en enfocar
            s_ = 2.4 * (1 - float(ss(0, .45, f / FPS - p['a'])))
            if s_ > .3: r = (cv2.GaussianBlur(r[0], (0, 0), s_), r[1], r[2])
    if r is None: return np.zeros((H, W, 3), np.float32) + .02, dict(fov=fov)
    im, z, mp = r
    if p['n'] == 'salir': im = cuneta(f, im, z, ojo, B, fov, w)
    if p['n'] == 'cerrar': im = sentada(f, im, z, ojo, B, fov, w, p['i0'])
    if mp is not None and mp.max() > .02:
        q = M.pegar(B, fov, SCR(ojo[1]) - ojo, pantalla(f))
        if q is not None: im = im * (1 - .85 * mp[..., None]) + q * mp[..., None] * 1.15
    im = cristal(f, im, z, ojo, B, fov, w, en('focof', f)); im = bruma(f, im, z, ojo, B, fov, w); im = lluvia(f, im, z, (ojo, B, fov), postura(min(N - 1, f + .5)), w); return im * claves(f, EXPO), dict(fov=fov)


def componer(f):
    if f < ISALE: return M.componer(f)
    if f >= ISALE + 3: return fuera(f)
    a, info = M.componer(f); b, _ = fuera(f); k = (f - ISALE + 1) / 4; return a * (1 - k) + b * k, info
def foto(f): im, info = componer(f); return (M.acabado(im, f, info)[..., ::-1] * 255 + .5).astype(np.uint8)
M.foto = foto


if __name__ == '__main__':
    a = sys.argv[1:]; os.makedirs(O, exist_ok=True)
    if a[0] == '--fotos':
        d = os.path.join(O, 'fotos'); os.makedirs(d, exist_ok=True)
        for t in a[1:]: t0 = time.time(); f = fr(float(t)); cv2.imwrite(os.path.join(d, f'{f:05d}.jpg'), foto(f), [1, 93]); print(t, f, f'{time.time() - t0:.1f} s', flush=True)
    if a[0] == '--trozos':
        d = os.path.join(O, 'trozos'); os.makedirs(d, exist_ok=True); i0, i1 = (int(a[1]), int(a[2])) if len(a) > 2 else (0, N)
        for i in range(i0 - i0 % 30, i1, 30):
            n = os.path.join(d, f'{i:05d}.mp4'); c = n + '.mio'
            if os.path.exists(n): continue
            try: os.close(os.open(c, os.O_CREAT | os.O_EXCL))
            except FileExistsError: continue
            t0 = time.time(); M.tramo(n, i, min(i + 30, N)); os.remove(c); print(f'TROZO {i} {time.time() - t0:.0f} s', flush=True)
