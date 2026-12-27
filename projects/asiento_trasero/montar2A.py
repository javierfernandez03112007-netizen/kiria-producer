"""«Asiento trasero 2» con la A, «El túnel» · MONTAJE. Usa montar.py (la mirada, el interior, el espejo que se abre) y le añade lo del túnel:
las lámparas que barren el coche (blender/tunel.py), el espejo por dentro como una cámara que gira (asiento, cristal empañado con huellas, luneta con el túnel que se queda atrás),
las gotas que caen de la nada, y la pantalla que dibuja lo que hay alrededor (web/pantalla.js).
Uso: python3 montar2A.py --cajas | --atras | --fotos t… | --ensayo paso [ini fin] | --trozos [ini fin]"""
import json, math, os, sys, time
from functools import lru_cache
os.environ.setdefault('LINEA', 'linea2A.json'); os.environ.setdefault('CARRETERA', 'out/cap2A/carretera'); os.environ.setdefault('HORA', '03:12')
import cv2
import numpy as np
import montar as M
from montar import A, D, FPS, H, N, OJO, PX, W, base, en, encajar, espectro, dibujo, rad, sale, suave
import pantallas as PT
import pantallas2 as P2
RAIZ = M.RAIZ; M.SAL = os.path.join(RAIZ, 'out', 'cap2A'); S, E = D['S'], D['E']; BOCA_T = D['t_boca']; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
FASES = np.array([-17., -11.5, -8., -5.6, -4., -2.8, -1.9, -1.1, -.3, .5, 1.3, 2.2, 3.3, 4.8, 7., 11.]); LAMP = np.array([x for x, _ in D['lamparas']]); SODIO = np.array([1., .53, .19], np.float32); CE = np.array([-.07, 0., 1.31])
G_VER, G_ESP = float(os.environ.get('G_VER', 5.)), float(os.environ.get('G_ESP', 15.))          # cuánto alumbra una lámpara: mirando al frente · en el espejo (los ojos hechos a la oscuridad)


# ================================================================ las luces
def lamparas(f):
    """Qué lámparas alumbran ahora el interior: [(fase, peso)] y lo cerca que está la más próxima (y en metros del coche)."""
    s = en('s', f); o = []; cer = 99.
    for y in s - LAMP:
        if abs(y) < abs(cer): cer = float(y)
        if y <= -26 or y >= 17: continue
        if y < FASES[0]: o.append((0, (y + 26) / 9))
        elif y >= FASES[-1]: o.append((15, (17 - y) / 6))
        else: j = int(np.searchsorted(FASES, y, 'right')); u = (y - FASES[j - 1]) / (FASES[j] - FASES[j - 1]); o += [(j - 1, 1 - u), (j, u)]
    return [(i, float(k)) for i, k in o if k > .004], cer


_luces = M.luces
def luces(f):
    w = _luces(f); t = f / FPS; tu = float(ss(-.10, .16, t - BOCA_T)); g = en('guin', f); esp = max(en('portal', f), .55 * max(0., 1 - abs(g - 43.9) / 9)); amb = 1 + 11.5 * esp
    if t > S[4] - .15:                                      # la pantalla ya no es la de la pregunta: el dibujo, casi negro y azul (y rojo cuando sale ella)
        q = en('preg', f); de = float(ss(0, .3, t - D['dentro_t'])); pr = en('preg2', f); br = en('pbr', f); d = np.array([.50, .66, .95]) + de * np.array([1.5, .10, .04]) * (.8 + .2 * math.sin(t * 7)); p = np.array([.80, .90, 1.2]) + en('pa', f) * np.array([.16, .60, 1.35]) * (1 + 1.8 * max(0., -br)) + en('pb', f) * np.array([1.45, .18, .15]) * (1 + 1.8 * max(0., br)); d = d * (1 - pr) + p * pr; w['pantalla'] = w['pantalla'] * q + d * (1 + 1.15 * (amb - 1)) * (1 - q)
    if tu > 0:                                              # dentro del túnel: ni cielo ni lluvia; el rebote de los faros en la pared y las lámparas
        w['cielo'] = w['cielo'] * (1 - tu); w['fuera'] = w['fuera'] * (1 - tu) + np.array([1.35, 1.22, 1.0]) * (1 + (amb - 1) * .42) * tu; w['piloto'] = w['piloto'] * (1 - .30 * tu)
    c = en('cruce', f); w['fuera'] = w['fuera'] + c * np.array([15., 16.5, 18.5]); L, cer = lamparas(f); par = 1.                                                          # el otro coche, al pasar
    w['L'] = [(i, k * par) for i, k in L]; w['cL'] = SODIO * (G_VER + (G_ESP - G_VER) * min(1., esp)); w['cer'] = cer; w['tu'] = tu; w['amb'] = amb; return w
M.luces = luces


# ================================================================ las vistas, con las lámparas sumadas
DT = os.path.join(RAIZ, 'out', 'cap2A', 'vistas')
def _lampara(s, i, r):
    G = s.__dict__.setdefault('L', {}); x0, y0, x1, y1 = r
    if i not in G: a = os.path.join(DT, s.nombre, f'L{i:02d}.npy'); G[i] = np.load(a, mmap_mode='r') if os.path.exists(a) else None
    G = G[i]
    if G is None: return None
    h, w = G.shape[:2]
    if (w, h) == (s.W, s.H): return G[y0:y1, x0:x1].astype(np.float32)
    ex, ey = w / s.W, h / s.H; X0, Y0, X1, Y1 = max(0, int(x0 * ex) - 3), max(0, int(y0 * ey) - 3), min(w, int(x1 * ex) + 4), min(h, int(y1 * ey) + 4); return cv2.warpAffine(G[Y0:Y1, X0:X1].astype(np.float32), np.array([[ex, 0, (x0 + .5) * ex - .5 - X0], [0, ey, (y0 + .5) * ey - .5 - Y0]]), (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)


_mez = M.Vista.mezcla
def mezcla(s, w, r):
    q = s.ult
    if q and q[0] is w and q[1][0] <= r[0] and q[1][1] <= r[1] and q[1][2] >= r[2] and q[1][3] >= r[3]: return q[2][r[1] - q[1][1]:r[3] - q[1][1], r[0] - q[1][0]:r[2] - q[1][0]]
    h, r0 = M.HOLGURA[0], r; r = (max(0, r[0] - h), max(0, r[1] - h), min(s.W, r[2] + h), min(s.H, r[3] + h)); M.HOLGURA[0] = 0; o = np.array(_mez(s, w, r)); M.HOLGURA[0] = h
    for i, k in w.get('L', ()):
        q = _lampara(s, i, r)
        if q is not None: o += q * (w['cL'] * k) * (1. if s.som is None else s.som[r[1]:r[3], r[0]:r[2], None])
    s.ult = (w, r, o); return o[r0[1] - r[1]:r0[3] - r[1], r0[0] - r[0]:r0[2] - r[0]]
M.Vista.mezcla = mezcla
_ini = M.Vista.__init__
def _init(s, nombre, dir_=None): s.nombre = nombre; _ini(s, nombre, dir_)
M.Vista.__init__ = _init
VT = {}
def tunel(n):
    if n not in VT: VT[n] = M.Vista(n, DT)
    return VT[n]


# ================================================================ la pantalla
P2.BOT = (('A', 'Nos giramos', '', 372, 852, (44, 128, 238), (8, 19, 36)), ('B', 'Apagamos', 'la pantalla', 912, 1392, (232, 36, 28), (36, 8, 7))); P2._boton.cache_clear(); _central = PT.central; AHORA = [0.]
DP = os.path.join(RAIZ, 'out', 'cap2A', os.environ.get('PANT', 'pant'))
def espera(a, hace_falta):
    """Con --trozos, espera a un fotograma que aún se está calculando; solo si de verdad se calcula, y nunca más de dos minutos sin avisar."""
    t0 = time.time()
    while M.ESPERA[0] and hace_falta and not os.path.exists(a):
        if time.time() - t0 > 120: raise SystemExit(f'FALTA {a}')
        time.sleep(1)
@lru_cache(3)
def dib(i):
    a = os.path.join(DP, f'{i:05d}.png'); espera(a, D['ve_on'][min(i, N - 1)])
    im = cv2.imread(a); return np.zeros((PT.PH, PT.PW, 3), np.float32) if im is None else PT.halo(PT.lin(im[..., ::-1].astype(np.float32) / 255), 18, .14)
def central(*a):
    f = AHORA[0]; t = f / FPS; el = en('preg', f); pr = en('preg2', f); b = None
    if el > .001 or t < S[4] - .16: b = _central(*a)
    if el < .999 and t >= S[4] - .16 and pr < .999: d = dib(int(round(f))); b = d if b is None or el <= .001 else b * el + d * (1 - el)
    if pr > .001: k = suave(min(1., 2.2 * pr)); q = P2.pregunta2(suave(max(0., 2 * pr - 1)), en('pa', f), en('pb', f), en('pbr', f)); b = q if pr >= .999 or b is None else b * (1 - k) + q * k          # primero se apaga el dibujo: dos letreros nunca a la vez
    return b
PT.central = central


# ================================================================ dentro del espejo, en el túnel: una cámara que gira en (−.07, 0, 1.31)
class Ojo: W, H, k = W, H, 1.
OJ = Ojo(); _vista, _dimg, _dmapa = M.vista, M.dentro_img, M.dentro_mapa; en_tunel = lambda f: f / FPS >= BOCA_T
M.vista = lambda n: OJ if n == 'dentro' and en_tunel(AHORA[0]) else _vista(n)
def dentro_mapa(f, qx, qy, p):
    if not en_tunel(f): return _dmapa(f, qx, qy, p)
    kp = math.tan(rad(en('ef', f)) / 2) / math.tan(rad(M.FOV_P) / 2); k = 1.75 * (kp / 1.75) ** p; OJ.k = H / 2 / math.tan(rad(en('ef', f)) / 2); OJ.W = W if p > .985 else 1620; OJ.k = OJ.k if p > .985 else min(OJ.k, 1620 * (1 + 2.2 * p ** 3)); OJ.H = H; return qx * k, qy * k
M.dentro_mapa = dentro_mapa
_G = {}
def rejilla(w):
    if w not in _G: _G[w] = np.meshgrid(np.arange(0, w + PX, PX) + .0, np.arange(0, H + PX, PX) + .0)
    return _G[w]
def amp(m, w): return cv2.warpAffine(m.astype(np.float32), np.array([[1 / PX, 0, 0], [0, 1 / PX, 0]], np.float64), (w, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)


@lru_cache(1)
def cristal_():
    """La ventanilla: polinomio dirección → (y, z) del cristal, y dónde está en cada vista."""
    c, m = tunel('cristal'), {}; q = np.load(os.path.join(DT, 'cristal', 'vidrio.npy')); h, w = q.shape[:2]; j, i = np.meshgrid(np.arange(w), np.arange(h)); k = h / 2 / math.tan(rad(c.c['fov']) / 2); d = ((j + .5 - w / 2) / k)[..., None] * c.B[0] - ((i + .5 - h / 2) / k)[..., None] * c.B[1] + c.B[2]; ok = np.isfinite(q[..., 0]); a, b = -d[..., 1] / d[..., 0], -d[..., 2] / d[..., 0]
    P = lambda a, b: np.stack([np.ones_like(a), a, b, a * a, a * b, b * b, a ** 3, a * a * b, a * b * b, b ** 3], -1); X, *_ = np.linalg.lstsq(P(a[ok], b[ok]), q[ok], rcond=None); print('cristal: error', np.abs(P(a[ok], b[ok]) @ X - q[ok]).max(0), flush=True) if os.environ.get('VER') else None
    for n in ('dentro', 'cristal'): z = np.isfinite(np.load(os.path.join(DT, n, 'vidrio.npy'))[..., 0]).astype(np.float32); m[n] = cv2.GaussianBlur(z, (0, 0), 2.6)
    v0 = np.load(os.path.join(M.DV, 'dentro', 'ventana.npy')).astype(np.float32).reshape(1657, 1275); v0[660:] = 0; z = cv2.resize(m['dentro'], (1275, 1657)); lu = dict(dentro=v0 * (np.arange(1275)[None] > 420), luneta=(1 - ss(.42, .85, tunel('luneta').M['alfa'])).astype(np.float32)); lu['luneta'][:int(.375 * lu['luneta'].shape[0])] = 0; lu['luneta'][int(.53 * lu['luneta'].shape[0]):] = 0; return P, X, m, lu
TX = {}
def textura(n):
    if n not in TX: TX[n] = {k: v.astype(np.float32) for k, v in np.load(os.path.join(RAIZ, 'out', 'cap2A', n + '.npz')).items()}
    return TX[n]
VH = dict(Y0=.34, Z1=1.37, PM=3600.)


# regueros: gotas de agua que bajan de las huellas (y, z de donde sale, cuándo empieza, velocidad en m/s, grosor)
PI1, PI2 = D['pie1'], D['pie2']; RE = [(.803, 1.104, PI1 + .45, .015, .0024), (.772, 1.272, PI1 + 1.0, .024, .0021), (.650, 1.092, PI2 + .5, .012, .0021), (.690, 1.262, PI2 + .8, .021, .0019), (.838, 1.225, S[17] + .3, .012, .0017)]
def apoya(t, t0): return .92 * float(ss(0, .26, t - t0)) + .08 * float(ss(.26, 1.3, t - t0))          # el pie que se apoya: el contacto crece de golpe y luego se asienta
def regueros(Y, Z, t):
    """Camino limpio que va dejando cada gota y la gota gorda de la punta."""
    c, b = np.zeros_like(Y), np.zeros_like(Y)
    for y, z, t0, v, r in RE:
        d = t - t0
        if d <= 0: continue
        l = v * d * (1 + .25 * math.sin(d * 5 + y * 40)); zz = z - l; x = y + .0011 * np.sin((z - Z) * 210 + y * 90) + .0007 * np.sin((z - Z) * 520); q = np.abs(Y - x); en_ = ss(zz - .0005, zz + .001, Z) * (1 - ss(z - .001, z + .001, Z)); c = np.maximum(c, ss(r * .95, r * .45, q) * en_); e = np.hypot((Y - (y + .0011 * math.sin(l * 210 + y * 90))) / (r * 1.25), (Z - zz) / (r * 1.7)); b = np.maximum(b, ss(1.05, .75, e))
    return c, b


CJ = np.load(os.path.join(RAIZ, 'out', 'cap2A', 'cojin.npz')); _z = CJ['z'].copy(); _m = ~np.isfinite(_z); _z[_m] = 0; _z = cv2.inpaint(((_z - .3) / .8 * 255).clip(0, 255).astype(np.uint8), _m.astype(np.uint8), 3, cv2.INPAINT_NS).astype(np.float32) / 255 * .8 + .3 * 1. if False else np.where(_m, .52, _z); _z = cv2.GaussianBlur(_z.astype(np.float32), (0, 0), 1.2)
def alto(x, y): return cv2.remap(_z, np.float32((x + .66) / .01), np.float32((y - .42) / .01), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
PUNTOS = [(-.372, .770, 1.010), (-.300, .790, .985), (-.420, .800, 1.030), (-.335, .735, .995)]          # de dónde se sueltan: las puntas de un pelo empapado que no se ve
PZ = [float(alto(np.array([[x]]), np.array([[y]]))[0, 0]) for x, y, _ in PUNTOS]; TCAE = [math.sqrt(2 * (z - s_) / 9.8) for (_, _, z), s_ in zip(PUNTOS, PZ)]
def pro(p, B, w): q = np.asarray(p, float) - CE; z = q @ B[2]; return w / 2 + (q @ B[0]) / z * OJ.k - .5, H / 2 - (q @ B[1]) / z * OJ.k - .5, z


def mojado(x, y, t):
    """Cuánto ha empapado ya el asiento (0…1) en cada punto."""
    q = np.zeros(x.shape, np.float32)
    for t0, i in D['gotas']:
        d = t - t0 - TCAE[i]
        if d > 0: r = np.random.default_rng(int(t0 * 1000)); cx, cy = PUNTOS[i][0] + r.normal(0, .006), PUNTOS[i][1] + r.normal(0, .006); s_ = .010 + .019 * (1 - math.exp(-d * 1.6)); q += .62 * np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s_ ** 2))
    return q


def gotas(im, f, B, w, lam, vo):
    """Las gotas: se hinchan en el aire, caen y salpican. Todo a la vez que el sonido (D['gotas'])."""
    t = f / FPS; ex = .5 / FPS; cu, br = np.zeros((H, vo), np.float32), np.zeros((H, vo), np.float32); hay = False; F = 16
    def raya(p0, p1, r, v, lienzo): cv2.line(lienzo, (int(p0[0] * F), int(p0[1] * F)), (int(p1[0] * F), int(p1[1] * F)), v, max(1, int(round(2 * r))), cv2.LINE_AA, 4)
    for t0, i in D['gotas']:
        d = t - t0; x, y, z = PUNTOS[i]; tc = TCAE[i]
        if -.50 < d <= 0:                                   # colgando de nada
            u = float(ss(-.50, -.04, d)); R = .0060 * (.35 + .65 * u); a, b, zz = pro((x + .0006 * math.sin(d * 40), y, z - .003 * u), B, vo); r = R / zz * OJ.k; hay = True
            cv2.ellipse(cu, (int(a * F), int(b * F)), (int(r * F), int(r * (1.05 + .35 * u) * F)), 0, 0, 360, .85, -1, cv2.LINE_AA, 4); cv2.ellipse(br, (int((a - .30 * r) * F), int((b - .38 * r) * F)), (int(r * .26 * F), int(r * .34 * F)), 25, 0, 360, 1., -1, cv2.LINE_AA, 4); cv2.ellipse(br, (int(a * F), int((b + .42 * r) * F)), (int(r * .62 * F), int(r * .40 * F)), 0, 20, 160, .55, max(1, int(r * .22)), cv2.LINE_AA, 4)
        if 0 < d + ex and d < tc:                           # cayendo (con el rastro de medio fotograma)
            d0, d1 = max(0., d), min(tc, d + ex); a0, b0, z0 = pro((x, y, z - 4.9 * d0 ** 2), B, vo); a1, b1, _ = pro((x, y, z - 4.9 * d1 ** 2), B, vo); r = .0054 / z0 * OJ.k; hay = True; q = min(1., 2.6 * r / max(1., b1 - b0)) ** .5; raya((a0, b0), (a1, b1), r, .75 * q, cu); raya((a0 - .3 * r, b0), (a1 - .3 * r, b1), r * .34, 1. * q, br)
        if tc <= d + ex and d < tc + .24:                   # la salpicadura
            r_ = np.random.default_rng(int(t0 * 977)); hay = True; dd = max(0., d - tc)
            for k in range(13):
                an, vr, vz, R = r_.uniform(0, 2 * math.pi), r_.uniform(.16, .62), r_.uniform(.45, 1.15), r_.uniform(.0007, .0019); P = lambda q: pro((x + vr * math.cos(an) * q, y + vr * math.sin(an) * q, PZ[i] + .003 + max(0., vz * q - 4.9 * q * q)), B, vo); p0, p1 = P(dd), P(dd + ex); v = 1 - ss(.10, .24, dd); raya(p0, p1, R / p0[2] * OJ.k, .5 * v, cu); raya(p0, p1, R * .5 / p0[2] * OJ.k, 1. * v, br)
            a, b, zz = pro((x, y, PZ[i] + .002), B, vo); rr = (.006 + .17 * dd) / zz * OJ.k; cv2.ellipse(br, (int(a * F), int(b * F)), (int(rr * F), int(rr * .52 * F)), 0, 0, 360, float(.55 * (1 - ss(.02, .16, dd))), 2, cv2.LINE_AA, 4)
    if not hay: return im
    cu, br = cv2.GaussianBlur(cu, (0, 0), .7), cv2.GaussianBlur(br, (0, 0), .8); luz = np.array([.62, .74, .92], np.float32) * .85 + SODIO * lam * 2.4; return im * (1 - cu[..., None] * .55) + (cu[..., None] * .10 + br[..., None] * 1.0) * luz


@lru_cache(1)
def correa_dentro():
    """La correa, para que la mancha del asiento quede por debajo."""
    try: K = M.atras().dk[-1]; t = M.Trozo(K, guarda=True); v = _vista('dentro'); q, r = encajar(np.dstack([t.alfa()] * 3), t, v); o = np.zeros((v.H, v.W), np.float32); o[r[1]:r[3], r[0]:r[2]] = q[..., 0]; return cv2.dilate(np.clip(o, 0, 1), np.ones((5, 5)))
    except Exception as e: print('correa:', e); return np.zeros((1657, 1275), np.float32)


DAT = os.path.join(RAIZ, 'out', 'cap2A', 'atras')
try: SEVE = json.load(open(os.path.join(RAIZ, 'out', 'cap2A', 'cajas_atras.json')))                                # fotogramas en que asoma la luneta (los demás no se calculan)
except OSError: SEVE = []
@lru_cache(2)
def tunel_atras(f):
    a = os.path.join(DAT, f'{f:05d}.png')
    espera(a, f < len(SEVE) and SEVE[f])
    im = cv2.imread(a) if os.path.exists(a) else None; return np.zeros((336, 1440, 3), np.float32) if im is None else (2e-3 * np.exp(im[..., ::-1].astype(np.float32) / 255 * math.log(2.5e5)) - 2e-3).clip(0, 300)


@lru_cache(1)
def pecho():
    """Cuánto se mueve cada punto de la vista «dentro» al llenarse el pecho que no está: la correa en diagonal, más en el medio; el resto, casi nada."""
    a = correa_dentro(); y, x = np.mgrid[0:1657, 0:1275].astype(np.float32); f = np.nonzero(a.max(1) > .5)[0]; y0, y1 = f[0], f[-1]; u = np.clip((y - y0) / max(1., (y1 - y0) * .74), 0, 1); p = np.sin(np.pi * u) ** 1.2; q = cv2.GaussianBlur(cv2.dilate(a, np.ones((31, 31))), (0, 0), 16.); return (q * p).astype(np.float32)
EMPUJE = [float(v) for v in os.environ.get('EMPUJE', '15,-9').split(',')]          # hacia dónde se va la correa en esa vista (píxeles)
def respira(im, f):
    r = float(en('resp', f))
    if r < .02: return im
    q = pecho(); y, x = np.mgrid[0:q.shape[0], 0:q.shape[1]].astype(np.float32); return cv2.remap(im, x - q * r * EMPUJE[0], y - q * r * EMPUJE[1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def dentro_img(f, w):
    if not en_tunel(f): return respira(_dimg(f, w), f)
    t = f / FPS; p = en('portal', f); q = suave(p * 1.05); g0, c0 = D['chico']; g, c = g0 + (en('eg', f) - g0) * q, c0 + (en('ec', f) - c0) * q; vo = OJ.W; B = base(g, c, 0); gx, gy = rejilla(vo); d = ((gx + .5 - vo / 2) / OJ.k)[..., None] * B[0] - ((gy + .5 - H / 2) / OJ.k)[..., None] * B[1] + B[2]
    gan = 1.45 + .90 * suave(p * 1.15); w = {k: (z * gan if k in M.GR else z) for k, z in w.items()}; im, side, rear, cor = np.zeros((H, vo, 3), np.float32), np.zeros((H, vo), np.float32), np.zeros((H, vo), np.float32), np.zeros((H, vo), np.float32); P, X, mv, lu = cristal_()
    for n in ('dentro', 'cristal', 'luneta'):
        v = tunel(n); mx, my = v.mapa(d); rc = v.recorte(mx, my)
        if rc is None: continue
        mx, my = amp(np.nan_to_num(mx, nan=-1e4), vo), amp(np.nan_to_num(my, nan=-1e4), vo); bo = np.minimum(np.minimum(mx, v.W - 1 - mx), np.minimum(my, v.H - 1 - my)); a = ss(0, v.W * (.012 if n == 'dentro' else .10), bo).astype(np.float32)
        if a.max() < .004: continue
        if n == 'dentro' and en('resp', f) > .02 and t < S[13]: k_ = v.W / 1275; q_ = cv2.remap(pecho(), (mx + .5) / k_ - .5, (my + .5) / k_ - .5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT) * float(en('resp', f)) * k_; mx, my = mx - q_ * EMPUJE[0], my - q_ * EMPUJE[1]
        a_ = a[..., None]; im = im * (1 - a_) + M.pasar(v.mezcla(w, rc), mx, my, rc) * a_; e = lambda z: cv2.remap(z, (mx + .5) * z.shape[1] / v.W - .5, (my + .5) * z.shape[0] / v.H - .5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        if n in mv: side = side * (1 - a) + ss(.38, .62, e(mv[n])) * a
        else: side = side * (1 - a)
        if n in lu: rear = rear * (1 - a) + e(lu[n]) * a
        else: rear = rear * (1 - a)
        if n == 'dentro': cor = e(correa_dentro()) * a
    lam = sum(k for _, k in w['L']) * math.exp(-(w['cer'] / 6.) ** 2) if w['L'] else 0.; D3 = np.stack([amp(d[..., i], vo) for i in range(3)], -1)
    # ---------------------------------------------------------------- la luneta: el túnel que se queda atrás, detrás de las gotas de lluvia
    if rear.max() > .01:
        T = tunel_atras(int(round(f))); c_ = rad(-2.6); z = D3[..., 1] * math.cos(c_) + D3[..., 2] * math.sin(c_); z = np.where(z > .05, z, np.nan); u, v_ = np.nan_to_num(D3[..., 0] / z, nan=9.), np.nan_to_num((D3[..., 2] * math.cos(c_) - D3[..., 1] * math.sin(c_)) / z, nan=9.); L = textura('lluvia'); lx, ly = ((u / .46 + 1) * 1440).astype(np.float32), ((.12 - v_) / .23 * 720).astype(np.float32); s_ = lambda k: cv2.remap(L[k], lx, ly, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); g_, dx, dy, bz = (s_(k) for k in ('a', 'dx', 'dy', 'br'))
        X_, Y_ = lambda u: ((u / .45 + 1) * 720 - .5).astype(np.float32), lambda v: ((1 - v / .105) * 168 - .5).astype(np.float32); T = T * np.array([1., .96, .90], np.float32); T1 = cv2.GaussianBlur(T, (0, 0), 1.6); fon = cv2.remap(T1, X_(u), Y_(v_), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).clip(0); T2 = cv2.GaussianBlur(T, (0, 0), 3.); got = cv2.remap(T2, X_(u + dx * .30), Y_(v_ * .3 - .02 - dy * .10), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        o = fon * (1 - g_[..., None]) + got * g_[..., None] * (.35 + .75 * bz[..., None]); o += (g_ * ss(.55, .95, bz) * .010)[..., None] * SODIO * (1 + 14 * lam); im = im * (1 - rear[..., None]) + o * rear[..., None] * .20 * (1 + .75 * q)
    # ---------------------------------------------------------------- la ventanilla: empañada por dentro, y las huellas
    if side.max() > .01:
        a, b = -D3[..., 1] / D3[..., 0], -D3[..., 2] / D3[..., 0]; q2 = P(np.clip(a, -.2, 2.4), np.clip(b, -1, 1)) @ X; Y, Z = q2[..., 0], q2[..., 1]; V = textura('vaho'); mx, my = ((Y - VH['Y0']) * VH['PM']).astype(np.float32), ((VH['Z1'] - Z) * VH['PM']).astype(np.float32); s_ = lambda k, b=0.: cv2.remap(V[k], mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE if k in ('den', 'den0', 'fr') else cv2.BORDER_CONSTANT, borderValue=b); e1, e2 = apoya(t, PI1), apoya(t, PI2)
        if e2 >= 1: den, cla, cre, luz = s_('den'), s_('cla'), s_('cre'), s_('luz')
        elif e1 <= 0: den, luz = s_('den0'), s_('luz0'); cla = cre = np.zeros_like(den)
        else:                                              # cada huella crece por donde más aprieta el pie
            i = Y > .731; E_ = np.where(i, e1, e2).astype(np.float32); b_ = np.where(i, s_('p1', -1.), s_('p2', -1.)) - (1 - E_) * .62; hu = E_ > 0; cla = ss(-.02, .10, b_) * s_('am') * hu; cre = np.exp(-((b_ - .015) / .035) ** 2) * s_('cc') * hu; g_ = ss(.75, 1., E_); den, luz = s_('den0') * (1 - g_) + s_('den') * g_, s_('luz0') * (1 - g_) + s_('luz') * g_
        u_ = (t - D['l3'] + .75) / (S[14] + .45 - D['l3'] + .75); niebla = .34 + .66 * ss(-.14, .26, u_ * 1.42 - .14 - s_('fr')) if u_ < 1.05 else 1.; ca, pu = regueros(Y, Z, t); cla = np.maximum(cla, ca * .92); lla = lambda y, s: np.exp(-((Y - y) / s) ** 2)
        lu_ = np.zeros_like(Y); s0 = en('s', f)
        for y in s0 - LAMP:                                 # cada lámpara, por detrás del vaho
            if -16 < y < 14: lu_ += 1.05 / (1 + ((Y - y) / 1.05) ** 2) ** 1.5 + .05 * math.exp(-(y / 7.) ** 2)
        im = im * (1 - side[..., None]) + im[..., 1:2] * (SODIO / SODIO[1] * .85) * side[..., None]          # por el cristal no se ve el rojo de los pilotos
        k = den * (1 - cla) * niebla; ve = .12 + .88 * float(ss(D['l3'] - .30, D['l3'] + .10, t)); frio = (np.array([.050, .060, .074], np.float32) + np.array([.012, .002, .002], np.float32) * lla(1.15, .35)[..., None]) * ve; col = k[..., None] * (SODIO * (lu_ * .62)[..., None] + frio) + (luz * (1 - cla) * niebla + cre * .22 + pu * .5)[..., None] * (SODIO * (lu_ * .55)[..., None] + frio * 1.3)
        cr = im * (1 - np.clip(.72 * k + .25 * (1 - cla), 0, .95))[..., None] + col; im = im * (1 - side[..., None]) + cr * side[..., None]
    # ---------------------------------------------------------------- el asiento, que se empapa
    if t > S[7] and t < S[13] + .4 and D3[..., 2].min() < -.12:
        zc = np.full(gx.shape, .46, np.float32)
        for _ in range(6): k = (zc - CE[2]) / np.minimum(d[..., 2], -1e-3); x, y = CE[0] + d[..., 0] * k, CE[1] + d[..., 1] * k; zc = alto(x, y)
        k = (zc - CE[2]) / np.minimum(d[..., 2], -1e-3); x, y = CE[0] + d[..., 0] * k, CE[1] + d[..., 1] * k; ok = (d[..., 2] < -.12) & (x > -.62) & (x < -.10) & (y > .5) & (y < .875) & (np.abs(alto(x, y) - zc) < .012); mo = amp(np.where(ok, mojado(x, y, t), 0), vo)
        if mo.max() > .02: r = np.random.default_rng(3); x, y = amp(x, vo), amp(y, vo); n_ = ruido2(); nz = cv2.remap(n_, ((x + .7) * 900).astype(np.float32), ((y - .4) * 900).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); m = ss(.26, .40, mo + (nz - .5) * .18) * (1 - cor); im = im * (1 - .66 * m[..., None]); fi = cv2.remap(n_, ((x + .7) * 5200).astype(np.float32), ((y - .4) * 5200).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); im += (m * (.07 + .9 * ss(.62, .80, fi) * ss(.30, .62, nz)))[..., None] * (SODIO * lam * .16 + np.array([.010, .012, .015], np.float32))
    if t > S[7] - .3 and t < S[13]: im = gotas(im, f, B, w, lam, vo)
    # ---------------------------------------------------------------- ella, un fantasma: solo mientras gira la mirada
    h_ = sale([tuple(x) for x in D['ella_esp']], f)
    if h_:
        T = dibujo(h_[0]); L = espectro(T.pintar({**w, 'L': []}), T.W / 1000, h_[1], (.66, 1.08), .19); Bc = base(T.c['guin'], T.c['cab'], 0); kt = T.H / 2 / math.tan(rad(T.c['fov']) / 2); z = d @ Bc[2]; mx = np.where(z > .05, T.W / 2 + (d @ Bc[0]) / z * kt - .5 - T.x0, -1e4); my = np.where(z > .05, T.H / 2 - (d @ Bc[1]) / z * kt - .5 - T.y1, -1e4); q = cv2.remap(L, amp(mx, vo), amp(my, vo), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT); im = im * (1 - np.clip(q[..., 3:], 0, 1)) + q[..., :3].clip(0)
    x = (np.arange(vo) - vo / 2) / (W / 2); y = (np.arange(H)[:, None] - H / 2) / (H / 2); return im * (1 - .40 * p * np.clip(np.hypot(x * .72, y * .78), 0, 1.3) ** 2.2)[..., None].astype(np.float32)
@lru_cache(1)
def ruido2(): r = np.random.default_rng(8); o = sum(cv2.resize(r.random((k, k)).astype(np.float32), (720, 720), interpolation=cv2.INTER_CUBIC) * a for k, a in ((12, .5), (36, .3), (110, .2))); return np.clip(o, 0, 1)
M.dentro_img = dentro_img


_comp = M.componer
def componer(f):
    AHORA[0] = f; im, info = _comp(f); return im, info
M.componer = componer
_caja = M.caja
def caja(f): AHORA[0] = f; return _caja(f)
M.caja = caja


# ================================================================ los ojos se hacen a la oscuridad: en el túnel, entre lámpara y lámpara, se ve más (en un móvil quedaba negro)
E_OSC, E_LAMP = [float(v) for v in os.environ.get('EXPO', '1.50,1.12').split(',')]
def expo(f):
    t = f / FPS
    if t < BOCA_T: return 1.
    c = lamparas(f)[1]; return 1 + float(ss(0, 1.1, t - BOCA_T)) * (E_LAMP + (E_OSC - E_LAMP) * (1 - math.exp(-(c / 8.) ** 2)) - 1)
_aca = M.acabado
M.acabado = lambda im, f, info: _aca(im * expo(f), f, info)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == '--atras':                                   # en qué fotogramas asoma la luneta por el espejo (para no calcular los demás)
        P, X, mv, lu = cristal_(); o = []
        for f in range(N):
            v_ = bool(D['luneta'][f])
            if v_:
                p = en('portal', f); q = suave(p * 1.05); g0, c0 = D['chico']; B = base(g0 + (en('eg', f) - g0) * q, c0 + (en('ec', f) - c0) * q, 0); k = H / 2 / math.tan(rad(en('ef', f)) / 2); vo = W if p > .985 else 1620; k = k if p > .985 else min(k, 1620 * (1 + 2.2 * p ** 3)); x, y = np.meshgrid(np.arange(0, vo, 24), np.arange(0, H, 24)); d = ((x - vo / 2) / k)[..., None] * B[0] - ((y - H / 2) / k)[..., None] * B[1] + B[2]; v_ = False
                for n in lu:
                    mx, my = tunel(n).mapa(d); ok = np.isfinite(mx) & (mx >= 0) & (mx < tunel(n).W) & (my >= 0) & (my < tunel(n).H); v_ |= bool((lu[n][my[ok].astype(int), mx[ok].astype(int)] > .1).any())
            o.append(v_)
        json.dump(o, open(os.path.join(M.SAL, 'cajas_atras.json'), 'w')); print('luneta a la vista en', sum(o), 'de', int(sum(D['luneta'])))
    if a[0] == '--cajas': q = [caja(f) if D['fuera'][f] else None for f in range(N)]; json.dump(q, open(os.path.join(M.SAL, 'cajas.json'), 'w')); v = [x for x in q if x]; print(len(v), 'con carretera de', sum(D['fuera']), '· parte media de la imagen:', round(sum((x[2] - x[0]) * (x[3] - x[1]) for x in v) / len(v), 3))
    if a[0] == '--trozos':
        M.ESPERA[0] = json.load(open(os.path.join(M.SAL, 'cajas.json'))); d = os.path.join(M.SAL, 'trozos'); os.makedirs(d, exist_ok=True); i0, i1 = (int(a[1]), int(a[2])) if len(a) > 2 else (0, N)
        for i in range(i0 - i0 % 30, i1, 30):
            n = os.path.join(d, f'{i:05d}.mp4'); c = n + '.mio'
            if os.path.exists(n): continue
            try: os.close(os.open(c, os.O_CREAT | os.O_EXCL))
            except FileExistsError: continue
            t0 = time.time(); M.tramo(n, i, min(i + 30, N)); os.remove(c); print(f'TROZO {i} {time.time() - t0:.0f} s', flush=True)
    if a[0] == '--ensayo':                                  # --ensayo paso [ini fin]: uno de cada «paso» fotogramas, a media resolución, en out/cap2A/ensayo (se lanzan varios a la vez)
        d = os.path.join(M.SAL, 'ensayo'); os.makedirs(d, exist_ok=True); pa = int(a[1]); i0, i1 = (int(a[2]), int(a[3])) if len(a) > 3 else (0, N)
        for f in range(i0 - i0 % pa, i1, pa):
            n = os.path.join(d, f'{f:05d}.jpg')
            try: os.close(os.open(n, os.O_CREAT | os.O_EXCL))
            except FileExistsError: continue
            cv2.imwrite(n, cv2.resize(M.foto(f), (W // 2, H // 2), interpolation=cv2.INTER_AREA), [1, 90])
    if a[0] == '--fotos':
        d = os.path.join(M.SAL, 'fotos'); os.makedirs(d, exist_ok=True)
        for x in a[1:]: t0 = time.time(); f = int(x[1:]) if x[0] == 'f' else int(round(float(x) * FPS)); cv2.imwrite(os.path.join(d, f'{f:05d}.jpg'), M.foto(f), [1, 93]); print(x, f, f'{time.time() - t0:.1f} s', flush=True)
