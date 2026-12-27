# HORNO DE LAS LETRAS: Inter Black → glifos 3D (bisel redondeado, canto, espalda y celosía) con el sol y la oclusión cocidos por vértice, atlas de distancias
# (para las sombras y el filo de los trozos), trozos de Voronoi y tabla de espaciado óptico. Unidad: 1 = altura de la mayúscula.  uso: python3 hornear.py
#   → glifos.bin (geometría) · sdf.png (atlas) · chapa.png (textura de la chapa) · metricas.js (anchos y pares)        pip: fonttools shapely scipy numpy mapbox_earcut pillow
import json, math, os, numpy as np, mapbox_earcut as ec
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box
from shapely.ops import unary_union
from shapely import affinity
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import Voronoi
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); F = TTFont(AQUI + '/../../../../engine/fonts/Inter-Black.otf')
GS, CM, CAP = F.getGlyphSet(), F.getBestCmap(), F['OS/2'].sCapHeight
CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÑ0123456789€ÁÉÍÓÚ¿?¡!,.:-/'; ROTAS = 'KICAOER'
T, B = 0.16, 0.022; H = T / 2; SOL = np.array([-0.649, 0.742, -0.168]); S2 = SOL[:2] / np.linalg.norm(SOL[:2]); SZ = -SOL[2] / np.linalg.norm(SOL[:2])

def contorno(ch):
    p = DecomposingRecordingPen(GS); GS[CM[ord(ch)]].draw(p); R, c = [], []
    for op, a in p.value:
        if op == 'moveTo': c = [a[0]]
        elif op == 'lineTo': c.append(a[0])
        elif op == 'curveTo':
            P = [np.array(q, float) for q in (c[-1],) + a]; u, v = P[1] - P[0], P[3] - P[2]; ang = abs(math.atan2(u[0] * v[1] - u[1] * v[0], u @ v)); n = max(3, math.ceil(math.degrees(ang) / 9))
            c += [tuple((1 - s)**3 * P[0] + 3 * (1 - s)**2 * s * P[1] + 3 * (1 - s) * s * s * P[2] + s**3 * P[3]) for s in np.linspace(0, 1, n + 1)[1:]]
        elif op in ('closePath', 'endPath'): R.append(c)
    P = [Polygon(np.array(c) / CAP).buffer(0) for c in R if len(c) > 2]; P.sort(key=lambda q: -q.area); out = Polygon()
    for q in P: out = out.symmetric_difference(q) if out.contains(q.representative_point()) else out.union(q)
    x0, _, x1, _ = out.bounds; out = affinity.translate(out, -(x0 + x1) / 2, 0); r = B * 1.06
    if ch in '¿¡,': out = affinity.translate(out, 0, -out.bounds[1] if ch != ',' else 0.0)     # se apoyan en el suelo
    if ch == ',': out = affinity.translate(out, 0, -out.bounds[1])
    out = out.buffer(-r, quad_segs=3).buffer(2 * r, quad_segs=3).buffer(-r, quad_segs=3)            # esquinas de chapa doblada: el bisel cabe justo
    return out.simplify(0.0011)

partes = lambda g: list(g.geoms) if isinstance(g, MultiPolygon) else [] if g.is_empty else [g] if g.geom_type == 'Polygon' else [q for q in g.geoms if q.geom_type == 'Polygon']
def anillo(c, paso=0.2):                          # puntos del contorno, con los tramos largos partidos
    P = np.array(c.coords)[:-1]; out = []
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]; n = max(1, math.ceil(np.linalg.norm(b - a) / paso)); out += [a + (b - a) * j / n for j in range(n)]
    return np.array(out)
def normales(P):                                  # hacia fuera (material a la izquierda del avance); devuelve la normal y el alargue de la esquina
    e = np.roll(P, -1, 0) - P; e /= np.linalg.norm(e, axis=1)[:, None] + 1e-12; n = np.stack([e[:, 1], -e[:, 0]], 1); m = n + np.roll(n, 1, 0); m /= np.linalg.norm(m, axis=1)[:, None] + 1e-9
    return m, np.minimum(1 / np.maximum(0.35, (m * n).sum(1)), 1.6)

cruz = lambda a: (a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 1, 1] - a[:, 0, 1]) * (a[:, 2, 0] - a[:, 0, 0])

class Malla:
    def __init__(s): s.p, s.n, s.a, s.i, s.k = [], [], [], [], 0
    def pon(s, P, N, A, I): s.p.append(np.asarray(P, float)); s.n.append(np.asarray(N, float)); s.a.append(np.asarray(A, float)); s.i.append(np.asarray(I, int).reshape(-1) + s.k); s.k += len(P)
def cara(pol, z, nz):
    V, I, k = [], [], 0
    for q in partes(pol):
        r = [np.array(c.coords)[:-1] for c in [q.exterior, *q.interiors]]; v = np.concatenate(r); t = ec.triangulate_float64(v, np.cumsum([len(x) for x in r]).astype(np.uint32)).reshape(-1, 3); V.append(v); I.append(t + k); k += len(v)
    return np.concatenate(V), np.concatenate(I)
def barra(M, a, b, g, lados=4, ao=0.8):
    a, b = np.array(a, float), np.array(b, float); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, [0, 0, 1] if abs(d[2]) < 0.8 else [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(d, u)
    P, N, I = [], [], []
    for j in range(lados):
        t = (j + 0.5) * 2 * math.pi / lados; n = u * math.cos(t) + w * math.sin(t); P += [a + n * g, b + n * g]; N += [n, n]; q = (j + 1) % lados; I += [2 * j, 2 * j + 1, 2 * q + 1, 2 * j, 2 * q + 1, 2 * q]
    M.pon(P, N, [[0, 0.85, ao, 0]] * len(P), I)

def glifo(ch, g, lejos=False):
    M = Malla(); g0 = g; g = g.simplify(0.0045) if lejos else g; lados = 3 if lejos else 4; c30 = [math.radians(x) for x in (0, 30, 60, 90)]
    # aro: (hacia dentro, z, normal (fuera, z), parte): 1 cara · 0.5 canto · 0.25 espalda · 0 celosía
    ARO = [(B * (1 - math.sin(t)), H - B * (1 - math.cos(t)), math.sin(t), math.cos(t), [1, 1, 0.92, 0.6][j]) for j, t in enumerate(c30)] + [(0, -H + B * 0.6, 0.95, -0.3, 0.45), (B * 0.6, -H, 0.35, -0.94, 0.3)]
    if lejos: ARO = [(B * 0.85, H, 0.25, 0.97, 1), (0, H - B * 0.8, 0.9, 0.42, 0.72), (0, -H, 0.98, -0.2, 0.42)]      # de lejos (< 130 px de alto): un chaflán y listo
    for q in partes(g):
        q = Polygon(q.exterior, q.interiors); from shapely.geometry.polygon import orient; q = orient(q, 1); aros = [anillo(c, 0.4 if lejos else 0.2) for c in [q.exterior, *q.interiors]]; desde = []; todos = []
        for P in aros:
            m, al = normales(P); V, N, A, I = [], [], [], []; n = len(P)
            ao = []
            for p, nn in zip(P, m):                       # oclusión: abanico de rayos en el plano de la letra
                s = 0
                for w in (-60, -30, 0, 30, 60):
                    a = math.radians(w); d = np.array([nn[0] * math.cos(a) - nn[1] * math.sin(a), nn[0] * math.sin(a) + nn[1] * math.cos(a)]); o = p + nn * 0.004; h = LineString([o, o + d * 0.45]).intersection(g)
                    s += 1 if h.is_empty else min(1, h.distance(Point(o)) / 0.45)
                ao.append(0.25 + 0.75 * s / 5)
            for (de, z, nr, nz, pa) in ARO:
                L = max(0.02, (z + H) / SZ)
                for j, (p, nn) in enumerate(zip(P, m)):
                    w = p - nn * de * al[j]; V.append([*w, z]); N.append([*(nn * nr), nz]); o = p + nn * 0.006; so = 1 if nr < 0.4 else 0 if nn @ S2 < -0.2 and nr > 0.9 else (1 if LineString([o, o + S2 * L]).intersection(g).length < 0.004 else 0)
                    A.append([pa, so, ao[j] if pa < 0.95 else 1, 0])
            for r in range(len(ARO) - 1):
                for j in range(n): a, b = r * n + j, r * n + (j + 1) % n; I += [a, a + n, b, b, a + n, b + n]
            desde.append(M.k); todos.append(n); M.pon(V, N, A, I)
        for r, giro in ((0, 1), (len(ARO) - 1, -1)):       # tapas: comparten los vértices del aro
            idx = np.concatenate([np.arange(d + r * n, d + (r + 1) * n) for d, n in zip(desde, todos)]); v = np.concatenate(aros); t = ec.triangulate_float64(v, np.cumsum(todos).astype(np.uint32)).reshape(-1, 3)
            a = v[t]; ar = cruz(a); t = np.where((ar * giro > 0)[:, None], t, t[:, ::-1]); M.i.append(idx[t].reshape(-1))
    # --- celosía de detrás: montantes donde hay letra que sujetar, largueros, cruces y tirantes al suelo
    x0, y0, x1, y1 = g.bounds; zc = -H - 0.035; zp = -H - 0.36; W = x1 - x0
    if ch not in ',.':
        xs = np.arange(x0 + 0.06, x1 - 0.055, 0.02); cub = [LineString([(x, 0), (x, y1)]).intersection(g).length / y1 for x in xs]; post = []
        for i in np.argsort([-c - 0.12 * abs(x) for c, x in zip(cub, xs)]):
            if cub[i] > (0.42 if post else 0) and all(abs(xs[i] - x) > 0.27 for x in post) and len(post) < 4: post.append(float(xs[i]))
        if len(post) == 1: post = [post[0] - 0.05, post[0] + 0.05]
        post.sort()
        for x in post:
            s = LineString([(x, 0), (x, y1)]).intersection(g); alto = s.bounds[3] - 0.03; barra(M, (x, -0.1, zc), (x, alto, zc), 0.017, lados)
            barra(M, (x, alto * 0.86, zc), (x, 0.05, zp), 0.014, 3)
            if lejos: continue
            barra(M, (x, alto * 0.45, zc), (x, 0.36, zp * 0.62 + zc * 0.38), 0.01, 3)   # tirante y codal
            barra(M, (x, -0.05, zp * 0.7 + zc * 0.3), (x, 0.36, zp * 0.62 + zc * 0.38), 0.01, 3)
        for y in (0.13, 0.5, 0.87):
            s = LineString([(x0 + 0.03, y * y1), (x1 - 0.03, y * y1)]).intersection(g)
            if s.is_empty: continue
            a, b = s.bounds[0], s.bounds[2]; barra(M, (min(a, post[0]), y * y1, zc - 0.02), (max(b, post[-1]), y * y1, zc - 0.02), 0.013, lados)
        for a, b in zip(post[:-1], post[1:]):
            if b - a < 0.2: continue
            barra(M, (a, 0.13 * y1, zc - 0.03), (b, 0.5 * y1, zc - 0.03), 0.009, 3); barra(M, (b, 0.5 * y1, zc - 0.03), (a, 0.87 * y1, zc - 0.03), 0.009, 3)
    return M

def silueta(g):                                   # prisma pelado, para la sombra
    M = Malla(); g = g.simplify(0.006)                # con la cara y el canto basta: todo rayo que cruza el prisma toca uno de los dos
    for q in partes(g):
        for z in (H,): v, t = cara(q, z, 1); M.pon(np.c_[v, np.full(len(v), z)], [[0, 0, 1]] * len(v), [[0] * 4] * len(v), t)
        for an in [q.exterior, *q.interiors]:
            P = np.array(an.coords)[:-1]; n = len(P); M.pon([[*p, z] for z in (H, -H) for p in P], [[0, 0, 1]] * 2 * n, [[0] * 4] * 2 * n, [i for j in range(n) for i in (j, j + n, (j + 1) % n, (j + 1) % n, j + n, (j + 1) % n + n)])
    return M

def trozos(ch, g, n=34):                          # Voronoi con semillas repartidas (relajadas). Cada trozo es CHAPA rota: la plancha de la cara con su filo y, si toca el borde, la tira de canto que le cuelga. Detrás, 9 planchas de la espalda
    rs = np.random.RandomState(ord(ch) * 7 + 3); x0, y0, x1, y1 = g.bounds; M = Malla(); cen = []; k = 0; FI = 0.022
    from shapely.geometry.polygon import orient
    def celdas(n):
        S = []; lejos = [(-9, -9), (9, -9), (9, 9), (-9, 9), (0, 14), (0, -14), (14, 0), (-14, 0)]
        while len(S) < n:
            p = rs.rand(2) * [x1 - x0, y1 - y0] + [x0, y0]
            if g.contains(Point(p)): S.append(p)
        def C():
            V = Voronoi(np.array(list(S) + lejos)); return [Polygon(V.vertices[V.regions[V.point_region[i]]]).convex_hull.intersection(g) for i in range(len(S))]
        S = [np.array(p) * 0.45 + 0.55 * np.array(c.representative_point().coords[0]) for p, c in zip(S, C())]; return C()
    for cara_, cs in ((1, celdas(n)), (0, celdas(9))):
        for q in [q for c in cs for q in partes(c)]:
            if q.area < 0.0012: continue
            q = orient(q.simplify(0.0015), 1); ce = q.centroid.coords[0]; r = [rs.rand(), rs.rand(), rs.rand()]; k += 1
            for z, s in (((H, 1), (H - FI, -1)) if cara_ else ((-H, -1), (-H + 0.012, 1))):
                v, t = cara(q, z, s); a = v[t]; t = np.where((cruz(a) * s > 0)[:, None], t, t[:, ::-1]); fuera = (s > 0) == bool(cara_); M.pon(np.c_[v, np.full(len(v), z)], [[0, 0, s]] * len(v), [[1 if fuera and cara_ else 0.3, 1, 1 if fuera else 0.45, 0 if fuera else 1]] * len(v), t); cen += [[*ce, *r]] * len(v)
            if not cara_: continue
            for an in [q.exterior, *q.interiors]:
                P = np.array(an.coords)[:-1]
                for j in range(len(P)):
                    a, b = P[j], P[(j + 1) % len(P)]; e = b - a; L = np.linalg.norm(e)
                    if L < 1e-6: continue
                    nn = [e[1] / L, -e[0] / L, 0]; borde = g.boundary.distance(Point((a + b) / 2)) < 0.004; z1 = -H if borde else H - FI
                    M.pon([[*a, H], [*b, H], [*b, z1], [*a, z1]], [nn] * 4, [[0.5 if borde else 0.4, 1, 0.8, 0 if borde else 1]] * 4, [0, 3, 1, 1, 3, 2]); cen += [[*ce, *r]] * 4
    print('  trozos', ch, k); return M, np.array(cen)

# --------------------------------------------------------------- todo a un bin
G = {c: contorno(c) for c in CH}; bin_, cab = bytearray(), {'T': T, 'B': B, 'glifos': {}, 'trozos': {}}
def echa(a):
    while len(bin_) % 4: bin_.append(0)
    o = len(bin_); bin_.extend(a.tobytes()); return o
def guarda(M):
    p, n, a, i = (np.concatenate(x) for x in (M.p, M.n, M.a, M.i)); n = n / (np.linalg.norm(n, axis=1)[:, None] + 1e-9)
    p4 = np.c_[np.round(p * 16384), np.zeros(len(p))].astype(np.int16); n4 = np.c_[np.round(n * 127), np.zeros(len(n))].astype(np.int8)
    return {'n': len(p), 'i': len(i), 'p': echa(p4), 'no': echa(n4), 'a': echa(np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)), 'ix': echa(i.astype(np.uint16))}
CEL, COL, PX, MX = 96, 9, 64.0, 0.75                 # celda de 96 px, 64 px por unidad: cubre x ±0,75 · y −0,1…1,4
FI = math.ceil(len(CH) / COL); AT = np.zeros((FI * CEL, COL * CEL), np.uint8); SS = 4
for j, c in enumerate(CH):
    g = G[c]; x0, y0, x1, y1 = g.bounds; assert max(-x0, x1) < MX and y1 < 1.36, (c, g.bounds)
    cab['glifos'][c] = {**guarda(glifo(c, g)), 'lejos': guarda(glifo(c, g, True)), 'sombra': guarda(silueta(g)), 'c': j, 'b': [round(v, 4) for v in g.bounds]}
    from PIL import ImageDraw
    n = CEL * SS; im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im); f = lambda P: [((x + MX) * PX * SS - 0.5, (y + 0.1) * PX * SS - 0.5) for x, y in P]
    for q in partes(g):
        d.polygon(f(q.exterior.coords), fill=255)
        for h in q.interiors: d.polygon(f(h.coords), fill=0)
    m = np.array(im) > 127; sd = (distance_transform_edt(m) - distance_transform_edt(~m)) / (PX * SS); sd = sd.reshape(CEL, SS, CEL, SS).mean((1, 3))
    r, k = divmod(j, COL); AT[r * CEL:(r + 1) * CEL, k * CEL:(k + 1) * CEL] = np.clip(np.round(127.5 + sd / 0.2 * 127.5), 0, 255)
Image.fromarray(AT).save(AQUI + '/sdf.png', optimize=True); cab['atlas'] = {'col': COL, 'fil': FI, 'cel': CEL, 'px': PX, 'x0': MX, 'y0': 0.1, 'rango': 0.2}
for c in ROTAS: M, cen = trozos(c, G[c]); cab['trozos'][c] = {**guarda(M), 'cen': echa(cen.astype(np.float32))}
h = json.dumps(cab, separators=(',', ':'), ensure_ascii=False).encode(); h += b' ' * (-(len(h) + 4) % 4); open(AQUI + '/glifos.bin', 'wb').write(np.uint32(len(h)).tobytes() + h + bytes(bin_))

# --------------------------------------------------------------- espaciado óptico: el blanco entre dos letras, medido a 40 alturas, igual para todas; nunca más juntas que MINI
ys = np.linspace(0.03, 0.97, 40); PER = {}
for c, g in G.items():
    x0, _, x1, y1 = g.bounds; L, R = [], []
    for y in ys:
        s = LineString([(-2, y), (2, y)]).intersection(g); L.append(9 if s.is_empty else s.bounds[0] - x0); R.append(9 if s.is_empty else x1 - s.bounds[2])
    ve = 3; PER[c] = (np.array(L), np.array(R), np.array([min(L[max(0, i - ve):i + ve + 1]) for i in range(40)]), np.array([min(R[max(0, i - ve):i + ve + 1]) for i in range(40)]))
OBJ, TOPE, MINI = 0.155, 0.31, 0.085
def par(a, b):
    Ra, Lb = PER[a][1], PER[b][0]; h = Ra + Lb; hm = PER[a][3] + PER[b][2]; lo, hi = -0.4, 0.4
    for _ in range(30):
        s = (lo + hi) / 2
        if np.minimum(h + s, TOPE).mean() < OBJ: lo = s
        else: hi = s
    return max(lo, MINI - hm.min(), -0.16)
PAR = [[round(par(a, b), 3) for b in CH] for a in CH]; W = [round(G[c].bounds[2] - G[c].bounds[0], 4) for c in CH]
open(AQUI + '/metricas.js', 'w').write('// COCIDO por hornear.py: ancho de cada letra y hueco óptico de cada pareja (en alturas de mayúscula). Funciones puras, sin three.js.\n'
 + f"export const CH = '{CH}', W = {json.dumps(W)},\n  PAR = {json.dumps(PAR, separators=(',', ':'))};\n"
 + """const K = Object.fromEntries([...CH].map((c, i) => [c, i])), HUECO = 0.4;
export const indice = c => K[c] ?? -1;
// ancho(texto, alto, sx) → { total, x: [centro de cada letra, desde el borde izquierdo] } en metros. ' ' y '_' son huecos en blanco. sx: estrechado horizontal
export function ancho(texto, alto = 1, sx = 1) {
  const L = [...texto], x = []; let p = 0, a = -1;
  for (const c of L) { const i = indice(c); if (i < 0) { x.push((p + HUECO / 2) * alto * sx); p += HUECO; a = -1; continue; } if (a >= 0) p += PAR[a][i]; x.push((p + W[i] / 2) * alto * sx); p += W[i]; a = i; }
  return { total: p * alto * sx, x };
}
""")
# --------------------------------------------------------------- la chapa (512², se repite): R nubes y chorretones · G juntas y remaches en relieve (0,5 = liso) · B desconchones
rs = np.random.RandomState(5); N = 512
def ruido(fx, fy): 
    f = np.fft.fft2(rs.randn(N, N)); u, v = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); r = np.real(np.fft.ifft2(f * np.exp(-((u / fx)**2 + (v / fy)**2)))); return (r - r.mean()) / r.std()
nub = ruido(5, 4) * 0.45 + ruido(17, 14) * 0.3; cho = ruido(60, 3) * 0.6 + ruido(130, 5) * 0.4; R = 0.5 + 0.17 * nub + 0.13 * cho + 0.03 * ruido(200, 200)
Y, X = np.mgrid[0:N, 0:N].astype(float); al = np.zeros((N, N))                # 4 planchas de 256 × 256 a matajunta
def junta(d): return np.exp(-(d / 2.2)**2) * -1.0 + np.exp(-((d - 4.6) / 2.0)**2) * 0.45
al += junta((Y - 8 + 128) % 256 - 128); f2 = ((Y - 8) % 512) >= 256; al += junta(np.where(f2, (X - 136 + 128) % 256 - 128, (X - 8 + 128) % 256 - 128))
fi = ((Y - 8) % 512) >= 256; co = np.where(fi, ((X - 136) % 512) >= 256, ((X - 8) % 512) >= 256); R += np.choose(fi * 2 + co, [0.05, -0.045, -0.02, 0.06])
baja = ((Y - 8) % 256) / 256; R -= np.clip(ruido(75, 2) - 0.75, 0, 2) * 0.17 * np.exp(-baja * 2.6) * (baja > 0.03)
def rem(cx, cy):                                                               # remache: cúpula iluminada por arriba a la izquierda, con su sombra
    global al
    dx, dy = (X - cx + 256) % 512 - 256, (Y - cy + 256) % 512 - 256; r = np.hypot(dx, dy); c = np.exp(-(r / 6.6)**6); al = al * (1 - c) + c * (0.25 - 0.11 * (dx * 0.6 + dy * 0.75)) - 0.6 * np.exp(-((np.hypot(dx - 2.5, dy - 3.2) - 7.6) / 2.4)**2) * (1 - c)
for i in range(8):
    for y in (30, 286): rem(32 + 64 * i, y); rem(32 + 64 * i, y - 44)
G_ = np.clip(0.5 + 0.42 * al, 0, 1); BB = np.clip(0.5 + 0.17 * (ruido(6, 5) * 0.75 + ruido(60, 34) * 0.6 + ruido(130, 90) * 0.3), 0, 1)
Image.fromarray((np.clip(np.stack([R, G_, BB], 2), 0, 1) * 255).astype(np.uint8)).save(AQUI + '/chapa.png', optimize=True)
print('bin', os.path.getsize(AQUI + '/glifos.bin') // 1024, 'KB · triángulos', {c: (v['i'] // 3, v['lejos']['i'] // 3, v['sombra']['i'] // 3) for c, v in cab['glifos'].items()})
